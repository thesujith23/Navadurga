// Billing API: invoices and quotations in Neon Postgres. Every action needs the admin session cookie.
import { checkToken, cookies, COOKIE } from "./_auth.mjs";
import { calcDocument, validateDocument, validateSettings, normalizeSettings, defaultSettings, makeNumber, PAY_STATUS } from "../admin/billing-core.js";

const json = (res, status, data) => {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(JSON.stringify(data));
};

class ApiError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

const readBody = req =>
  new Promise((resolve, reject) => {
    if (req.body && typeof req.body === "object") return resolve(req.body);
    let raw = "";
    req.on("data", c => { raw += c; if (raw.length > 400000) { reject(new ApiError("Request is too large.", 413)); req.destroy(); } });
    req.on("end", () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch { reject(new ApiError("Bad JSON body.", 400)); } });
    req.on("error", reject);
  });

let sqlClient = null;
let sqlUrl = "";
async function getSql() {
  const url = process.env.DATABASE_URL || "";
  if (!url) throw new ApiError("Billing database is not set up yet.", 503);
  if (!sqlClient || sqlUrl !== url) {
    let neon;
    try { ({ neon } = await import("@neondatabase/serverless")); }
    catch { throw new ApiError("Billing database is not set up yet.", 503); }
    sqlClient = neon(url);
    sqlUrl = url;
  }
  return sqlClient;
}

async function query(text, params = []) {
  const sql = await getSql();
  try {
    return await sql.query(text, params);
  } catch (err) {
    const code = err && err.code;
    if (code === "42P01" || code === "3D000") throw new ApiError("Billing database is not set up yet.", 503);
    throw err;
  }
}

const isoDate = v => {
  if (v instanceof Date) {
    return v.getFullYear() + "-" + String(v.getMonth() + 1).padStart(2, "0") + "-" + String(v.getDate()).padStart(2, "0");
  }
  return String(v ?? "").slice(0, 10);
};

const fromRow = row => {
  const doc = {
    id: row.id,
    type: row.type,
    number: row.number,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    customerEmail: row.customer_email || "",
    customerAddress: row.customer_address || "",
    issueDate: isoDate(row.issue_date),
    dueDate: isoDate(row.due_date),
    items: Array.isArray(row.items) ? row.items : [],
    discount: Number(row.discount) || 0,
    gstEnabled: !!row.gst_enabled,
    gstMode: row.gst_mode === "igst" ? "igst" : "cgst_sgst",
    cgstRate: Number(row.cgst_rate) || 0,
    sgstRate: Number(row.sgst_rate) || 0,
    igstRate: Number(row.igst_rate) || 0,
    notes: row.notes || "",
    terms: row.terms || "",
    paymentStatus: PAY_STATUS.includes(row.payment_status) ? row.payment_status : "unpaid",
    amountPaid: Number(row.amount_paid) || 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
  const totals = calcDocument(doc);
  return {
    ...doc,
    subtotal: totals.subtotal,
    tax: totals.tax,
    total: totals.total,
    balance: totals.balance,
    totals
  };
};

async function loadSettings() {
  const rows = await query("SELECT data FROM billing_settings WHERE id = 1");
  return rows.length ? normalizeSettings(rows[0].data) : defaultSettings();
}

async function nextSequence(type, year) {
  const rows = await query(
    `INSERT INTO billing_counters (type, year, seq) VALUES ($1, $2, 1)
     ON CONFLICT (type, year) DO UPDATE SET seq = billing_counters.seq + 1
     RETURNING seq`,
    [type, year]
  );
  return Number(rows[0].seq);
}

async function reserveNumber(type, issueDate, settings) {
  const year = Number(String(issueDate).slice(0, 4)) || new Date().getFullYear();
  const prefix = type === "quotation" ? settings.quotePrefix : settings.invoicePrefix;
  for (let attempt = 0; attempt < 25; attempt++) {
    const seq = await nextSequence(type, year);
    const number = makeNumber(prefix, year, seq);
    const exists = await query("SELECT 1 FROM billing_documents WHERE number = $1", [number]);
    if (!exists.length) return number;
  }
  throw new ApiError("Could not create a new number. Try again.", 500);
}

async function insertDocument(doc, totals, number, settings) {
  const rows = await query(
    `INSERT INTO billing_documents (
       type, number, customer_name, customer_phone, customer_email, customer_address,
       issue_date, due_date, items, discount, gst_enabled, gst_mode, cgst_rate, sgst_rate, igst_rate,
       subtotal, tax, total, amount_paid, payment_status, notes, terms, settings_snapshot
     ) VALUES (
       $1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23::jsonb
     ) RETURNING *`,
    [
      doc.type, number, doc.customerName, doc.customerPhone, doc.customerEmail, doc.customerAddress,
      doc.issueDate, doc.dueDate, JSON.stringify(doc.items), doc.discount, doc.gstEnabled, doc.gstMode,
      doc.cgstRate, doc.sgstRate, doc.igstRate, totals.subtotal, totals.tax, totals.total,
      doc.amountPaid, doc.paymentStatus, doc.notes, doc.terms, JSON.stringify(settings)
    ]
  );
  return rows[0];
}

export default async function handler(req, res) {
  const url = new URL(req.url || "/", "http://localhost");
  const action = url.searchParams.get("action") || "list";
  try {
    const session = checkToken(cookies(req)[COOKIE]);
    if (!session) return json(res, 401, { error: "Please log in again." });

    if (req.method === "GET" && action === "list") {
      const search = String(url.searchParams.get("search") || "").trim().slice(0, 80);
      const type = String(url.searchParams.get("type") || "").trim();
      const status = String(url.searchParams.get("status") || "").trim();
      const from = String(url.searchParams.get("from") || "").trim();
      const to = String(url.searchParams.get("to") || "").trim();
      const where = [];
      const params = [];
      if (search) {
        params.push("%" + search.replace(/[%_\\]/g, "\\$&") + "%");
        where.push(`(number ILIKE $${params.length} OR customer_name ILIKE $${params.length} OR customer_phone ILIKE $${params.length})`);
      }
      if (type === "invoice" || type === "quotation") {
        params.push(type);
        where.push(`type = $${params.length}`);
      }
      if (PAY_STATUS.includes(status)) {
        params.push(status);
        where.push(`payment_status = $${params.length}`);
        if (!type) where.push(`type = 'invoice'`);
      }
      if (/^\d{4}-\d{2}-\d{2}$/.test(from)) { params.push(from); where.push(`issue_date >= $${params.length}`); }
      if (/^\d{4}-\d{2}-\d{2}$/.test(to)) { params.push(to); where.push(`issue_date <= $${params.length}`); }
      const sqlText = `SELECT id, type, number, customer_name, customer_phone, customer_email, issue_date::text AS issue_date, due_date::text AS due_date,
          items, discount, gst_enabled, gst_mode, cgst_rate, sgst_rate, igst_rate,
          subtotal, tax, total, amount_paid, payment_status, notes, terms, created_at, updated_at
        FROM billing_documents
        ${where.length ? "WHERE " + where.join(" AND ") : ""}
        ORDER BY issue_date DESC, created_at DESC
        LIMIT 1000`;
      const rows = await query(sqlText, params);
      const documents = rows.map(fromRow);
      const summary = { count: documents.length, invoiced: 0, quotations: 0, paid: 0, outstanding: 0 };
      for (const d of documents) {
        if (d.type === "invoice") {
          summary.invoiced += d.total;
          summary.outstanding += d.balance;
          if (d.paymentStatus === "paid") summary.paid += d.total;
          else summary.paid += d.amountPaid;
        } else summary.quotations += d.total;
      }
      for (const k of ["invoiced", "quotations", "paid", "outstanding"]) summary[k] = Math.round(summary[k] * 100) / 100;
      return json(res, 200, { documents, summary });
    }

    if (req.method === "GET" && action === "get") {
      const id = String(url.searchParams.get("id") || "");
      if (!/^[0-9a-f-]{36}$/i.test(id)) return json(res, 400, { error: "Invoice id is not valid." });
      const rows = await query("SELECT * FROM billing_documents WHERE id = $1", [id]);
      if (!rows.length) return json(res, 404, { error: "Invoice not found." });
      return json(res, 200, { document: fromRow(rows[0]) });
    }

    if (req.method === "GET" && action === "nextNumber") {
      const type = url.searchParams.get("type") === "quotation" ? "quotation" : "invoice";
      const settings = await loadSettings();
      const year = new Date().getFullYear();
      const rows = await query("SELECT seq FROM billing_counters WHERE type = $1 AND year = $2", [type, year]);
      const seq = (rows.length ? Number(rows[0].seq) : 0) + 1;
      const prefix = type === "quotation" ? settings.quotePrefix : settings.invoicePrefix;
      return json(res, 200, { number: makeNumber(prefix, year, seq), assignedOnSave: true });
    }

    if (req.method === "GET" && action === "settings") {
      return json(res, 200, { settings: await loadSettings() });
    }

    if (req.method === "POST" && action === "settings") {
      const body = await readBody(req);
      const checked = validateSettings(body.settings);
      if (checked.error) return json(res, 400, { error: checked.error });
      await query(
        `INSERT INTO billing_settings (id, data, updated_at) VALUES (1, $1::jsonb, now())
         ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
        [JSON.stringify(checked.value)]
      );
      return json(res, 200, { ok: true, settings: checked.value });
    }

    if (req.method === "POST" && action === "create") {
      const body = await readBody(req);
      const input = { ...(body.document || {}), type: body.type === "quotation" ? "quotation" : (body.document && body.document.type) || "invoice" };
      const checked = validateDocument(input);
      if (checked.error) return json(res, 400, { error: checked.error });
      const doc = checked.value;
      const totals = calcDocument(doc);
      const settings = await loadSettings();
      const number = await reserveNumber(doc.type, doc.issueDate, settings);
      const saved = await insertDocument(doc, totals, number, settings);
      return json(res, 200, { ok: true, document: fromRow(saved) });
    }

    if (req.method === "POST" && action === "update") {
      const id = String(url.searchParams.get("id") || "");
      if (!/^[0-9a-f-]{36}$/i.test(id)) return json(res, 400, { error: "Invoice id is not valid." });
      const body = await readBody(req);
      const existing = await query("SELECT * FROM billing_documents WHERE id = $1", [id]);
      if (!existing.length) return json(res, 404, { error: "Invoice not found." });
      const old = fromRow(existing[0]);
      const checked = validateDocument({ ...(body.document || {}), type: old.type });
      if (checked.error) return json(res, 400, { error: checked.error });
      const doc = checked.value;
      const totals = calcDocument(doc);
      const rows = await query(
        `UPDATE billing_documents SET
           customer_name=$1, customer_phone=$2, customer_email=$3, customer_address=$4,
           issue_date=$5, due_date=$6, items=$7::jsonb, discount=$8, gst_enabled=$9, gst_mode=$10,
           cgst_rate=$11, sgst_rate=$12, igst_rate=$13, subtotal=$14, tax=$15, total=$16,
           amount_paid=$17, payment_status=$18, notes=$19, terms=$20, updated_at=now()
         WHERE id=$21 RETURNING *`,
        [
          doc.customerName, doc.customerPhone, doc.customerEmail, doc.customerAddress,
          doc.issueDate, doc.dueDate, JSON.stringify(doc.items), doc.discount, doc.gstEnabled, doc.gstMode,
          doc.cgstRate, doc.sgstRate, doc.igstRate, totals.subtotal, totals.tax, totals.total,
          doc.amountPaid, doc.paymentStatus, doc.notes, doc.terms, id
        ]
      );
      return json(res, 200, { ok: true, document: fromRow(rows[0]) });
    }

    if (req.method === "POST" && action === "duplicate") {
      const id = String(url.searchParams.get("id") || "");
      if (!/^[0-9a-f-]{36}$/i.test(id)) return json(res, 400, { error: "Invoice id is not valid." });
      const rows = await query("SELECT * FROM billing_documents WHERE id = $1", [id]);
      if (!rows.length) return json(res, 404, { error: "Invoice not found." });
      const src = fromRow(rows[0]);
      const now = new Date();
      const issueDate = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
      const due = new Date(now); due.setDate(due.getDate() + 15);
      const dueDate = due.getFullYear() + "-" + String(due.getMonth() + 1).padStart(2, "0") + "-" + String(due.getDate()).padStart(2, "0");
      const input = {
        ...src, issueDate, dueDate,
        paymentStatus: "unpaid", amountPaid: 0,
        terms: src.terms
      };
      const checked = validateDocument(input);
      if (checked.error) return json(res, 400, { error: checked.error });
      const doc = checked.value;
      const totals = calcDocument(doc);
      const settings = await loadSettings();
      const number = await reserveNumber(doc.type, doc.issueDate, settings);
      const saved = await insertDocument(doc, totals, number, settings);
      return json(res, 200, { ok: true, document: fromRow(saved) });
    }

    if (req.method === "POST" && action === "delete") {
      const id = String(url.searchParams.get("id") || "");
      if (!/^[0-9a-f-]{36}$/i.test(id)) return json(res, 400, { error: "Invoice id is not valid." });
      const rows = await query("DELETE FROM billing_documents WHERE id = $1 RETURNING id", [id]);
      if (!rows.length) return json(res, 404, { error: "Invoice not found." });
      return json(res, 200, { ok: true });
    }

    return json(res, 404, { error: "Unknown action." });
  } catch (err) {
    const status = err instanceof ApiError ? err.status : 500;
    const message = err instanceof ApiError ? err.message : (err && err.message ? err.message : "Server error.");
    return json(res, status, { error: message });
  }
}
