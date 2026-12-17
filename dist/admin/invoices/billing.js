// Billing admin: invoices, quotations, settings. Talks to /api/invoices.
// All totals and validation come from the shared billing-core.js module.
import {
  calcDocument, validateDocument, validateSettings, normalizeSettings, amountInWords,
  formatINR, formatDate, todayISO, STATUS_LABEL
} from "/admin/billing-core.js";

const API = "/api/invoices";
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const state = { docs: [], summary: null, settings: null, editingId: null, nextNumber: "", dirty: false, busy: false, view: "dashboard", dueTouched: false };
const ICONS = {
  copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>',
  trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13"/></svg>'
};
let listTimer = 0;
let toastTimer = 0;

function toast(text) {
  const el = $("toast");
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  requestAnimationFrame(() => el.classList.add("show"));
  toastTimer = setTimeout(() => { el.classList.remove("show"); setTimeout(() => { el.hidden = true; }, 360); }, 3600);
}

function setMsg(id, text, ok = false) {
  const el = $(id);
  if (!el) return;
  el.textContent = text || "";
  el.classList.toggle("ok", !!ok);
}

function setBusy(btn, busy, busyText, idleText) {
  if (!btn) return;
  btn.classList.toggle("is-busy", !!busy);
  btn.disabled = !!busy;
  const label = btn.querySelector(".btn-label");
  if (label) label.textContent = busy && busyText ? busyText : (idleText || label.textContent);
}

async function api(action, { params = {}, body = null, method } = {}) {
  const q = new URLSearchParams({ action, ...params });
  const res = await fetch(API + "?" + q.toString(), {
    method: method || (body ? "POST" : "GET"),
    credentials: "same-origin",
    headers: body ? { "content-type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    location.href = "/admin/?next=" + encodeURIComponent(location.pathname + location.search);
    throw new Error("Please log in again.");
  }
  if (!res.ok) {
    const err = new Error(data.error || "Request failed.");
    err.status = res.status;
    throw err;
  }
  return data;
}

/* ---------- views ---------- */
function showView(name) {
  state.view = name;
  for (const v of ["dashboard", "editor", "settings"]) $("view-" + v).hidden = v !== name;
  $("page-title").textContent = name === "editor" ? (state.doc && state.doc.type === "quotation" ? "Quotation" : "Invoice") : (name === "settings" ? "Billing settings" : "Billing");
  const tab = name === "settings" ? "settings" : "dashboard";
  for (const btn of document.querySelectorAll("[data-nav]")) {
    const on = btn.dataset.nav === tab;
    btn.classList.toggle("is-on", on);
    btn.setAttribute("aria-current", on ? "page" : "false");
  }
  $("view-editor").classList.remove("show-preview");
  for (const b of document.querySelectorAll(".mobile-tabs .tab-btn")) {
    const on = b.dataset.mobileTab === "edit";
    b.classList.toggle("is-on", on);
    b.setAttribute("aria-selected", String(on));
  }
  window.scrollTo(0, 0);
}

function setDirty(v) {
  state.dirty = !!v;
  $("dirty-dot").hidden = !state.dirty;
}

function updateFilterBadge() {
  const f = currentFilters();
  const n = [f.search, f.type, f.status, f.from, f.to].filter(Boolean).length;
  $("clear-filters").hidden = n === 0;
  $("filter-count").textContent = n ? "(" + n + ")" : "";
}

/* ---------- dashboard ---------- */
function currentFilters() {
  return {
    search: $("search").value.trim(),
    type: $("filter-type").value,
    status: $("filter-status").value,
    from: $("filter-from").value,
    to: $("filter-to").value
  };
}

async function loadList() {
  setMsg("dash-msg", "");
  try {
    const data = await api("list", { params: currentFilters() });
    state.docs = data.documents || [];
    state.summary = data.summary || null;
    renderSummary();
    renderDocs();
    updateFilterBadge();
  } catch (err) {
    setMsg("dash-msg", err.message || "Could not load invoices.");
  }
}

function renderSummary() {
  const s = state.summary || { count: 0, invoiced: 0, quotations: 0, paid: 0, outstanding: 0 };
  $("sum-invoiced").textContent = formatINR(s.invoiced);
  $("sum-paid").textContent = formatINR(s.paid);
  $("sum-outstanding").textContent = formatINR(s.outstanding);
  $("sum-quotes").textContent = formatINR(s.quotations);
  const invCount = state.docs.filter(d => d.type === "invoice").length;
  const quoteCount = state.docs.filter(d => d.type === "quotation").length;
  $("sum-count").textContent = invCount + (invCount === 1 ? " invoice" : " invoices");
  $("sum-quote-count").textContent = quoteCount + (quoteCount === 1 ? " quotation" : " quotations");
  const total = state.docs.length;
  $("dash-count").textContent = total ? total + (total === 1 ? " document found" : " documents found") : "No documents yet";
}

function statusPill(d) {
  if (d.type === "quotation") return '<span class="pill pill--quotation">Quotation</span>';
  return '<span class="pill pill--' + esc(d.paymentStatus) + '">' + esc(STATUS_LABEL[d.paymentStatus] || d.paymentStatus) + "</span>";
}

function renderDocs() {
  const body = $("docs-body");
  const docs = state.docs;
  $("docs-empty").hidden = docs.length > 0;
  $("docs-table").hidden = docs.length === 0;
  body.innerHTML = docs.map(d => {
    const typeLabel = d.type === "quotation" ? "Quotation" : "Invoice";
    return `<tr data-id="${esc(d.id)}" tabindex="0">
      <td data-label="Number"><div><span class="doc-num">${esc(d.number)}</span><span class="doc-sub">${typeLabel}</span></div></td>
      <td data-label="Customer"><div>${esc(d.customerName)}<span class="doc-sub">${esc(d.customerPhone)}</span></div></td>
      <td data-label="Issue date">${esc(formatDate(d.issueDate))}</td>
      <td data-label="Due date">${esc(formatDate(d.dueDate))}</td>
      <td data-label="Amount" class="num">${esc(formatINR(d.total))}</td>
      <td data-label="Status">${statusPill(d)}</td>
      <td data-label="Actions" class="actions"><div class="row-actions">
        <button class="mini-btn" type="button" data-act="open" data-id="${esc(d.id)}">Open</button>
        <button class="mini-btn icon-only" type="button" data-act="duplicate" data-id="${esc(d.id)}" title="Duplicate" aria-label="Duplicate ${esc(d.number)}">${ICONS.copy}</button>
        <button class="mini-btn icon-only danger" type="button" data-act="delete" data-id="${esc(d.id)}" title="Delete" aria-label="Delete ${esc(d.number)}">${ICONS.trash}</button>
      </div></td>
    </tr>`;
  }).join("");
}

function debouncedList() {
  clearTimeout(listTimer);
  listTimer = setTimeout(loadList, 280);
}

/* ---------- editor ---------- */
function blankItem() { return { service: "", description: "", qty: 1, unitPrice: 0 }; }

function newDocument(type) {
  const s = state.settings || {};
  return {
    type,
    number: "",
    customerName: "", customerPhone: "", customerEmail: "", customerAddress: "",
    issueDate: todayISO(0), dueDate: todayISO(15),
    items: [blankItem()],
    discount: 0,
    gstEnabled: !!s.defaultGstEnabled,
    gstMode: s.defaultGstMode === "igst" ? "igst" : "cgst_sgst",
    cgstRate: s.defaultCgstRate ?? 9,
    sgstRate: s.defaultSgstRate ?? 9,
    igstRate: s.defaultIgstRate ?? 18,
    notes: s.defaultNotes || "",
    terms: s.defaultTerms || "",
    paymentStatus: "unpaid",
    amountPaid: 0
  };
}

function docForForm() {
  const base = state.doc || {};
  return {
    type: base.type === "quotation" ? "quotation" : "invoice",
    number: base.number || "",
    customerName: $("f-customerName").value,
    customerPhone: $("f-customerPhone").value,
    customerEmail: $("f-customerEmail").value,
    customerAddress: $("f-customerAddress").value,
    issueDate: $("f-issueDate").value,
    dueDate: $("f-dueDate").value,
    items: Array.isArray(base.items) ? base.items.map(it => ({ ...it })) : [blankItem()],
    discount: $("f-discount").value,
    gstEnabled: $("f-gstEnabled").checked,
    gstMode: (document.querySelector('input[name="gstMode"]:checked') || {}).value === "igst" ? "igst" : "cgst_sgst",
    cgstRate: (document.getElementById("f-cgstRate") || {}).value ?? base.cgstRate ?? 0,
    sgstRate: (document.getElementById("f-sgstRate") || {}).value ?? base.sgstRate ?? 0,
    igstRate: (document.getElementById("f-igstRate") || {}).value ?? base.igstRate ?? 0,
    notes: $("f-notes").value,
    terms: $("f-terms").value,
    paymentStatus: (document.querySelector('input[name="paymentStatus"]:checked') || {}).value || "unpaid",
    amountPaid: $("f-amountPaid").value
  };
}

function syncRatesIntoState() {
  const doc = state.doc;
  if (!doc) return;
  const c = document.getElementById("f-cgstRate");
  const s = document.getElementById("f-sgstRate");
  const i = document.getElementById("f-igstRate");
  if (c) doc.cgstRate = c.value;
  if (s) doc.sgstRate = s.value;
  if (i) doc.igstRate = i.value;
}

function collectForm() {
  if (!state.doc) return;
  const doc = docForForm();
  if (doc.paymentStatus === "unpaid") doc.amountPaid = 0;
  else if (doc.paymentStatus === "paid") doc.amountPaid = "";
  state.doc = { ...state.doc, ...doc };
  setDirty(true);
  syncPaidField();
  updatePreview();
}

function syncPaidField() {
  const status = (document.querySelector('input[name="paymentStatus"]:checked') || {}).value || "unpaid";
  $("paid-wrap").hidden = status !== "partially_paid";
  if (status !== "partially_paid") {
    $("f-amountPaid").value = "";
  }
  if (status === "partially_paid" && state.doc && state.editingId && state.doc.amountPaid) {
    $("f-amountPaid").value = state.doc.amountPaid;
  }
}

function renderGst() {
  const doc = state.doc;
  const on = $("f-gstEnabled").checked;
  $("gst-box").hidden = !on;
  if (!on) return;
  const mode = (document.querySelector('input[name="gstMode"]:checked') || {}).value === "igst" ? "igst" : "cgst_sgst";
  const rate = (id, label, value) =>
    `<label class="fld"><span>${label} %</span><input id="${id}" type="number" min="0" max="100" step="0.01" inputmode="decimal" value="${esc(value)}"></label>`;
  $("gst-rates").innerHTML = mode === "igst"
    ? rate("f-igstRate", "IGST", doc.igstRate ?? 18)
    : rate("f-cgstRate", "CGST", doc.cgstRate ?? 9) + rate("f-sgstRate", "SGST", doc.sgstRate ?? 9);
}

function itemRowHtml(it, i, count) {
  return `<div class="item-row" data-item="${i}">
    <div class="item-fields">
      <label class="fld"><span>Service *</span><input data-k="service" maxlength="120" value="${esc(it.service)}" placeholder="e.g. HT panel installation"></label>
      <label class="fld"><span>Description</span><input data-k="description" maxlength="400" value="${esc(it.description)}" placeholder="Details (optional)"></label>
      <label class="fld"><span>Qty *</span><input data-k="qty" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(it.qty)}"></label>
      <label class="fld"><span>Unit price (₹) *</span><input data-k="unitPrice" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(it.unitPrice)}"></label>
      <div class="item-total"><span>Total</span><span data-line-total>${esc(formatINR((Number(it.qty) || 0) * (Number(it.unitPrice) || 0)))}</span></div>
    </div>
    <div class="item-btns">
      <button type="button" data-move="up" title="Move up" aria-label="Move item up" ${i === 0 ? "disabled" : ""}>↑</button>
      <button type="button" data-move="down" title="Move down" aria-label="Move item down" ${i === count - 1 ? "disabled" : ""}>↓</button>
      <button type="button" data-move="remove" class="danger" title="Remove item" aria-label="Remove item" ${count === 1 ? "disabled" : ""}>✕</button>
    </div>
  </div>`;
}

function renderItems() {
  const items = state.doc.items;
  $("items").innerHTML = items.map((it, i) => itemRowHtml(it, i, items.length)).join("");
}

function fillForm() {
  const doc = state.doc;
  const isQuote = doc.type === "quotation";
  $("editor-kind").textContent = isQuote ? "Quotation" : "Invoice";
  $("editor-title").textContent = state.editingId ? "Edit " + (isQuote ? "quotation" : "invoice") : "Create " + (isQuote ? "quotation" : "invoice");
  $("editor-number").textContent = doc.number
    ? "Number: " + doc.number
    : (state.nextNumber ? "Next number: " + state.nextNumber + " (assigned when you save)" : "Number is assigned when you save.");
  $("issue-label").textContent = isQuote ? "Quotation date *" : "Issue date *";
  $("due-label").textContent = isQuote ? "Valid until" : "Due date *";
  $("payment-group").hidden = isQuote;
  $("duplicate-btn").hidden = !state.editingId;
  $("delete-btn").hidden = !state.editingId;
  $("f-customerName").value = doc.customerName || "";
  $("f-customerPhone").value = doc.customerPhone || "";
  $("f-customerEmail").value = doc.customerEmail || "";
  $("f-customerAddress").value = doc.customerAddress || "";
  $("f-issueDate").value = doc.issueDate || "";
  $("f-dueDate").value = doc.dueDate || "";
  $("f-discount").value = doc.discount ?? 0;
  $("f-gstEnabled").checked = !!doc.gstEnabled;
  const mode = doc.gstMode === "igst" ? "igst" : "cgst_sgst";
  for (const radio of document.querySelectorAll('input[name="gstMode"]')) radio.checked = radio.value === mode;
  $("f-notes").value = doc.notes || "";
  $("f-terms").value = doc.terms || "";
  const pay = doc.paymentStatus || "unpaid";
  for (const radio of document.querySelectorAll('input[name="paymentStatus"]')) radio.checked = radio.value === pay;
  $("f-amountPaid").value = pay === "partially_paid" ? (doc.amountPaid || "") : "";
  renderGst();
  renderItems();
  syncPaidField();
  updatePreview();
}

async function openEditor(doc, editingId) {
  state.doc = doc || newDocument("invoice");
  state.editingId = editingId || null;
  state.nextNumber = "";
  state.dueTouched = !!editingId;
  setDirty(false);
  clearErrors();
  setMsg("editor-msg", "");
  if (!state.editingId) {
    try {
      const res = await api("nextNumber", { params: { type: state.doc.type } });
      state.nextNumber = res.number || "";
    } catch { /* number will still be assigned on save */ }
  }
  showView("editor");
  fillForm();
}

async function startNew(type) {
  await openEditor(newDocument(type), null);
}

async function openSaved(id) {
  try {
    const data = await api("get", { params: { id } });
    const doc = normalizeDoc(data.document);
    await openEditor(doc, doc.id);
  } catch (err) {
    toast(err.message || "Could not open the invoice.");
  }
}

function normalizeDoc(raw) {
  const doc = { ...raw };
  doc.items = Array.isArray(doc.items) && doc.items.length ? doc.items.map(it => ({
    service: it.service || "", description: it.description || "",
    qty: it.qty ?? 1, unitPrice: it.unitPrice ?? 0
  })) : [blankItem()];
  return doc;
}

function updateItemTotals(row, it) {
  const el = row.querySelector("[data-line-total]");
  if (el) el.textContent = formatINR((Number(it.qty) || 0) * (Number(it.unitPrice) || 0));
}

function clearErrors() {
  for (const el of document.querySelectorAll(".ferr")) el.remove();
  for (const el of document.querySelectorAll(".invalid")) el.classList.remove("invalid");
}

function findErrorField(msg) {
  if (/Customer name/i.test(msg)) return $("f-customerName");
  if (/phone/i.test(msg)) return $("f-customerPhone");
  if (/customer email/i.test(msg)) return $("f-customerEmail");
  if (/issue date/i.test(msg)) return $("f-issueDate");
  if (/due date/i.test(msg)) return $("f-dueDate");
  if (/discount/i.test(msg)) return $("f-discount");
  if (/IGST/i.test(msg)) return document.getElementById("f-igstRate");
  if (/CGST|SGST/i.test(msg)) return document.getElementById("f-cgstRate");
  if (/Amount received/i.test(msg)) return $("f-amountPaid");
  const item = msg.match(/^Item (\d+)/i);
  if (item) {
    const row = document.querySelector('[data-item="' + (Number(item[1]) - 1) + '"]');
    if (row) {
      if (/quantity/i.test(msg)) return row.querySelector('[data-k="qty"]');
      if (/unit price/i.test(msg)) return row.querySelector('[data-k="unitPrice"]');
      return row.querySelector('[data-k="service"]');
    }
    return $("add-item");
  }
  if (/line item/i.test(msg)) return $("add-item");
  return null;
}

function showValidationError(msg) {
  clearErrors();
  setMsg("editor-msg", msg);
  const input = findErrorField(msg);
  if (!input) return;
  input.classList.add("invalid");
  const p = document.createElement("p");
  p.className = "ferr";
  p.textContent = msg;
  const row = input.closest("[data-item]");
  if (row) row.querySelector(".item-fields").appendChild(p);
  else {
    const fld = input.closest(".fld");
    if (fld) fld.appendChild(p);
  }
  try { input.focus({ preventScroll: true }); } catch { /* ignore */ }
  if (input.scrollIntoView) input.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}

async function saveDoc() {
  if (state.busy) return;
  const doc = docForForm();
  syncRatesIntoState();
  const checked = validateDocument(doc);
  if (checked.error) {
    showValidationError(checked.error);
    return;
  }
  clearErrors();
  setMsg("editor-msg", "");
  state.busy = true;
  const btn = $("save-btn");
  setBusy(btn, true, "Saving…", "Save");
  try {
    const payload = { type: doc.type, document: checked.value };
    const res = state.editingId
      ? await api("update", { params: { id: state.editingId }, body: payload })
      : await api("create", { body: payload });
    const saved = normalizeDoc(res.document);
    state.doc = saved;
    state.editingId = saved.id;
    state.dueTouched = true;
    setDirty(false);
    state.nextNumber = "";
    clearErrors();
    fillForm();
    setMsg("editor-msg", "Saved " + saved.number + ".", true);
    toast("Saved " + saved.number + ".");
    loadList();
  } catch (err) {
    setMsg("editor-msg", err.message || "Could not save.");
  } finally {
    state.busy = false;
    setBusy(btn, false, "", "Save");
  }
}

async function duplicateDoc() {
  if (!state.editingId) return;
  try {
    const res = await api("duplicate", { params: { id: state.editingId }, body: {} });
    const copy = normalizeDoc(res.document);
    state.docs = state.docs;
    await openEditor(copy, copy.id);
    setMsg("editor-msg", "Copy created: " + copy.number, true);
    toast("Copy created: " + copy.number);
    loadList();
  } catch (err) {
    setMsg("editor-msg", err.message || "Could not duplicate.");
  }
}

async function deleteDoc(id, number) {
  if (!id) return;
  if (!window.confirm("Delete " + (number || "this document") + "? This cannot be undone.")) return;
  try {
    await api("delete", { params: { id }, body: {} });
    toast("Deleted " + (number || "document") + ".");
    if (state.editingId === id) {
      state.editingId = null;
      state.doc = null;
      showView("dashboard");
    }
    loadList();
  } catch (err) {
    setMsg(state.view === "dashboard" ? "dash-msg" : "editor-msg", err.message || "Could not delete.");
  }
}

/* ---------- live preview ---------- */
function bizText(settings) {
  const s = settings || {};
  return String(s.address || "").trim();
}

function previewHtml(doc, totals, settings) {
  const s = { businessName: "Navadurga Electricals", ...(settings || {}) };
  const isQuote = doc.type === "quotation";
  const badge = isQuote ? "" : `<span class="pv-badge pv-badge--${esc(doc.paymentStatus)}">${esc(STATUS_LABEL[doc.paymentStatus] || "Unpaid")}</span>`;
  const bizLines = [
    s.address ? esc(s.address) : "",
    [s.phone ? "Phone: " + esc(s.phone) : "", s.email ? esc(s.email) : ""].filter(Boolean).join("  ·  "),
    s.gstin ? "GSTIN: " + esc(s.gstin) : ""
  ].filter(Boolean).join("\n");
  const itemRows = totals.lines.map((l, i) => `<tr>
    <td class="num">${i + 1}</td>
    <td><span class="pv-item-name">${esc(l.service || "Service name")}</span>${l.description ? `<span class="pv-item-desc">${esc(l.description)}</span>` : ""}</td>
    <td class="num">${esc(l.qty)}</td>
    <td class="num">${esc(formatINR(l.unitPrice))}</td>
    <td class="num">${esc(formatINR(l.amount))}</td>
  </tr>`).join("");
  const totalRows = [];
  totalRows.push(`<div class="pv-total-row"><span>Subtotal</span><span>${esc(formatINR(totals.subtotal))}</span></div>`);
  if (totals.discount > 0) totalRows.push(`<div class="pv-total-row"><span>Discount</span><span>- ${esc(formatINR(totals.discount))}</span></div>`);
  if (totals.cgst > 0) totalRows.push(`<div class="pv-total-row"><span>CGST (${esc(totals.cgstRate)}%)</span><span>${esc(formatINR(totals.cgst))}</span></div>`);
  if (totals.sgst > 0) totalRows.push(`<div class="pv-total-row"><span>SGST (${esc(totals.sgstRate)}%)</span><span>${esc(formatINR(totals.sgst))}</span></div>`);
  if (totals.igst > 0) totalRows.push(`<div class="pv-total-row"><span>IGST (${esc(totals.igstRate)}%)</span><span>${esc(formatINR(totals.igst))}</span></div>`);
  totalRows.push(`<div class="pv-total-row grand"><span>Total</span><span>${esc(formatINR(totals.total))}</span></div>`);
  if (!isQuote) {
    if (totals.amountPaid > 0) totalRows.push(`<div class="pv-total-row"><span>Amount paid</span><span>${esc(formatINR(totals.amountPaid))}</span></div>`);
    if (doc.paymentStatus !== "paid") totalRows.push(`<div class="pv-total-row balance"><span>Balance due</span><span>${esc(formatINR(totals.balance))}</span></div>`);
  }
  const payLines = [
    s.bankName ? "Bank: " + esc(s.bankName) : "",
    s.accountName ? "Account name: " + esc(s.accountName) : "",
    s.accountNumber ? "Account no: " + esc(s.accountNumber) : "",
    s.ifsc ? "IFSC: " + esc(s.ifsc) : "",
    s.upi ? "UPI: " + esc(s.upi) : ""
  ].filter(Boolean).join("\n");
  const infoBlocks = [];
  if (payLines) infoBlocks.push(`<div class="pv-info-block"><p class="pv-box-label">Payment details</p><p>${payLines}</p></div>`);
  if (doc.notes && doc.notes.trim()) infoBlocks.push(`<div class="pv-info-block"><p class="pv-box-label">Notes</p><p>${esc(doc.notes)}</p></div>`);
  if (doc.terms && doc.terms.trim()) infoBlocks.push(`<div class="pv-info-block"><p class="pv-box-label">Terms and conditions</p><p>${esc(doc.terms)}</p></div>`);
  const customerLines = [
    doc.customerPhone ? esc(doc.customerPhone) : "",
    doc.customerEmail ? esc(doc.customerEmail) : "",
    doc.customerAddress ? esc(doc.customerAddress) : ""
  ].filter(Boolean).join("\n");
  return `
    <div class="pv-top">
      <div class="pv-brand">
        <span class="pv-logo" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z"/></svg></span>
        <div>
          <p class="pv-biz-name">${esc(s.businessName || "Navadurga Electricals")}</p>
          ${bizLines ? `<p class="pv-biz-line">${bizLines}</p>` : ""}
        </div>
      </div>
      <div class="pv-doc">
        <p class="pv-doc-title">${isQuote ? "Quotation" : "Invoice"}</p>
        <p class="pv-doc-num">${esc(doc.number || state.nextNumber || "Number on save")}</p>
        <p class="pv-doc-date">${isQuote ? "Date: " : "Issue date: "}${esc(formatDate(doc.issueDate))}</p>
        ${badge}
      </div>
    </div>
    <div class="pv-meta">
      <div>
        <p class="pv-box-label">Bill to</p>
        <p class="pv-cust-name">${esc(doc.customerName || "Customer name")}</p>
        ${customerLines ? `<p class="pv-cust-line">${customerLines}</p>` : ""}
      </div>
      <div class="pv-dates">
        <div class="pv-date-row"><span>${isQuote ? "Quotation date" : "Issue date"}</span><b>${esc(formatDate(doc.issueDate))}</b></div>
        <div class="pv-date-row"><span>${isQuote ? "Valid until" : "Due date"}</span><b>${esc(formatDate(doc.dueDate))}</b></div>
        ${isQuote ? "" : `<div class="pv-date-row"><span>Amount due</span><b>${esc(formatINR(totals.balance))}</b></div>`}
      </div>
    </div>
    <table class="pv-table">
      <thead><tr><th>#</th><th>Service and description</th><th class="num">Qty</th><th class="num">Rate</th><th class="num">Amount</th></tr></thead>
      <tbody>${itemRows || `<tr><td colspan="5" style="text-align:center;color:#5b635c">Add a line item</td></tr>`}</tbody>
    </table>
    <div class="pv-totals-wrap"><div class="pv-totals">${totalRows.join("")}</div></div>
    <div class="pv-words"><b>Amount in words</b>${esc(amountInWords(totals.total))}</div>
    ${infoBlocks.length ? `<div class="pv-info">${infoBlocks.join("")}</div>` : ""}
    <div class="pv-footer">
      <span>${esc(s.businessName || "Navadurga Electricals")}${s.gstin ? " · GSTIN " + esc(s.gstin) : ""}</span>
      <span>Thank you for your business.</span>
    </div>`;
}

function updatePreview() {
  const el = $("preview-paper");
  if (!el || !state.doc) return;
  const doc = docForForm();
  if (doc.paymentStatus === "paid" && doc.type === "invoice") doc.amountPaid = calcDocument({ ...doc, amountPaid: 0 }).total;
  const totals = calcDocument(doc);
  el.innerHTML = previewHtml(doc, totals, state.settings);
  const tc = $("totals-card");
  if (tc) tc.innerHTML = `
    <div><span>Subtotal</span><b>${esc(formatINR(totals.subtotal))}</b></div>
    <div><span>Discount</span><b>${totals.discount ? "- " + esc(formatINR(totals.discount)) : esc(formatINR(0))}</b></div>
    <div><span>Tax</span><b>${esc(formatINR(totals.tax))}</b></div>
    <div><span>Total</span><b class="total-b">${esc(formatINR(totals.total))}</b></div>`;
  const pb = $("pay-balance");
  if (pb) pb.textContent = formatINR(totals.balance);
  const pill = $("doc-status");
  if (pill) {
    const isQuote = doc.type === "quotation";
    const st = isQuote ? "quotation" : doc.paymentStatus;
    pill.className = "pill pill--" + st;
    pill.textContent = isQuote ? (doc.number || "Quotation") : (STATUS_LABEL[doc.paymentStatus] || "Unpaid");
    pill.hidden = false;
  }
}

/* ---------- PDF ---------- */
function pdfMoney(n) {
  return "Rs. " + (Math.round((Number(n) + Number.EPSILON) * 100) / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function pdfDate(iso) {
  return formatDate(iso).replace(/[^\x20-\x7E]/g, "-");
}

// Standard PDF fonts only cover Latin-1. Keep text safe.
function pdfSafe(text) {
  return String(text ?? "")
    .replace(/₹/g, "Rs. ")
    .replace(/[—–]/g, "-")
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\u00a0/g, " ")
    .replace(/·/g, "-")
    .replace(/[^\x00-\xFF]/g, "");
}

function generatePdf() {
  const doc = docForForm();
  const checked = validateDocument(doc);
  if (checked.error) { showValidationError(checked.error); return; }
  if (!window.jspdf || !window.jspdf.jsPDF) { setMsg("editor-msg", "PDF library did not load. Check your internet connection and reload."); return; }
  const d = { ...checked.value };
  // Make text safe for the PDF fonts.
  for (const key of ["customerName", "customerEmail", "customerAddress", "notes", "terms"]) d[key] = pdfSafe(d[key]);
  d.customerPhone = String(d.customerPhone || "").replace(/[^0-9+\-() ]/g, "");
  d.items = d.items.map(it => ({ ...it, service: pdfSafe(it.service), description: pdfSafe(it.description) }));
  const totals = calcDocument(d);
  const rawSettings = normalizeSettings(state.settings || {});
  const s = {
    ...rawSettings,
    businessName: pdfSafe(rawSettings.businessName), address: pdfSafe(rawSettings.address),
    phone: pdfSafe(rawSettings.phone), email: pdfSafe(rawSettings.email),
    bankName: pdfSafe(rawSettings.bankName), accountName: pdfSafe(rawSettings.accountName),
    accountNumber: pdfSafe(rawSettings.accountNumber), ifsc: pdfSafe(rawSettings.ifsc), upi: pdfSafe(rawSettings.upi)
  };
  const isQuote = d.type === "quotation";
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const W = 210, H = 297, M = 14;
  const INK = [17, 18, 16], MUTED = [91, 99, 92], ACCENT = [255, 217, 0];
  const money = pdfMoney;
  const number = (state.doc && state.doc.number) || state.nextNumber || "DRAFT";

  // Header
  let y = M;
  let leftY = y;
  // logo square
  pdf.setFillColor(...INK);
  pdf.roundedRect(M, leftY, 11, 11, 2.2, 2.2, "F");
  pdf.setTextColor(...ACCENT);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(15);
  pdf.text("N", M + 5.5, leftY + 7.7, { align: "center" });
  const leftX = M + 15;
  const leftW = 106;
  pdf.setTextColor(...INK);
  pdf.setFontSize(14);
  pdf.text(String(s.businessName || "Navadurga Electricals").toUpperCase(), leftX, leftY + 4.2);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8.3);
  pdf.setTextColor(...MUTED);
  let ly = leftY + 8;
  if (s.address) {
    const lines = pdf.splitTextToSize(s.address, leftW);
    pdf.text(lines, leftX, ly);
    ly += lines.length * 3.5;
  }
  const contact = [s.phone ? "Phone: " + s.phone : "", s.email ? s.email : ""].filter(Boolean).join("  |  ");
  if (contact) { pdf.text(contact, leftX, ly); ly += 3.5; }
  if (s.gstin) { pdf.text("GSTIN: " + s.gstin, leftX, ly); ly += 3.5; }
  leftY = Math.max(ly, leftY + 12);

  // Right block
  let rightY = y;
  pdf.setTextColor(...INK);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(17);
  pdf.text(isQuote ? "QUOTATION" : "TAX INVOICE", W - M, rightY + 4.5, { align: "right" });
  pdf.setFontSize(10);
  pdf.text(number, W - M, rightY + 10.2, { align: "right" });
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8.5);
  pdf.setTextColor(...MUTED);
  rightY += 14.5;
  pdf.text((isQuote ? "Date: " : "Issue date: ") + pdfDate(d.issueDate), W - M, rightY, { align: "right" });
  pdf.text((isQuote ? "Valid until: " : "Due date: ") + pdfDate(d.dueDate), W - M, rightY + 3.8, { align: "right" });
  if (!isQuote) {
    const status = STATUS_LABEL[d.paymentStatus] || "Unpaid";
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(...INK);
    pdf.setFontSize(8.5);
    pdf.text("Status: " + status, W - M, rightY + 7.6, { align: "right" });
  }
  const headerBottom = Math.max(leftY, rightY + 10) + 3;
  pdf.setDrawColor(...ACCENT);
  pdf.setLineWidth(1.1);
  pdf.line(M, headerBottom, W - M, headerBottom);

  // Bill to
  let cy = headerBottom + 7;
  const colY = cy;
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(7.6);
  pdf.setTextColor(...MUTED);
  pdf.text("BILL TO", M, cy);
  pdf.setTextColor(...INK);
  pdf.setFontSize(10.5);
  cy += 4.6;
  pdf.text(d.customerName, M, cy);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8.6);
  pdf.setTextColor(...MUTED);
  cy += 3.8;
  const custLines = [d.customerPhone, d.customerEmail, d.customerAddress].filter(Boolean).join("\n");
  if (custLines) {
    const lines = pdf.splitTextToSize(custLines, 110);
    pdf.text(lines, M, cy);
    cy += lines.length * 3.5;
  }
  // Right summary mini block
  let ry = colY;
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(7.6);
  pdf.setTextColor(...MUTED);
  pdf.text(isQuote ? "QUOTATION FOR" : "PAYMENT", W - M - 55, ry);
  pdf.setFontSize(8.6);
  pdf.setTextColor(...INK);
  ry += 4.4;
  pdf.text(isQuote ? "Not a tax invoice" : ("Balance due: " + money(totals.balance)), W - M - 55, ry);
  const metaBottom = Math.max(cy, ry + 2);

  // Items table
  const bodyRows = totals.lines.map((l, i) => [
    String(i + 1),
    l.service + (l.description ? "\n" + l.description : ""),
    String(l.qty),
    money(l.unitPrice),
    money(l.amount)
  ]);
  pdf.autoTable({
    startY: metaBottom + 5,
    margin: { left: M, right: M },
    head: [["#", "Service and description", "Qty", "Rate", "Amount"]],
    body: bodyRows,
    theme: "plain",
    styles: { font: "helvetica", fontSize: 8.6, cellPadding: { top: 2.4, bottom: 2.4, left: 2, right: 2 }, textColor: INK, lineColor: [217, 222, 218], lineWidth: { bottom: 0.2 } },
    headStyles: { fillColor: INK, textColor: [255, 255, 255], fontStyle: "bold", fontSize: 8, cellPadding: { top: 2.4, bottom: 2.4, left: 2, right: 2 } },
    columnStyles: { 0: { cellWidth: 9, halign: "right" }, 1: { cellWidth: "auto" }, 2: { cellWidth: 16, halign: "right" }, 3: { cellWidth: 28, halign: "right" }, 4: { cellWidth: 31, halign: "right" } },
    didParseCell: data => {
      if (data.section === "body") {
        if (data.column.index === 1) {
          data.cell.styles.fontStyle = "normal";
        }
      }
    }
  });
  let ty = pdf.lastAutoTable.finalY + 6;

  function ensure(space) {
    if (ty + space > H - 18) { pdf.addPage(); ty = M; }
  }

  // Totals box (right)
  const boxW = 72;
  const boxX = W - M - boxW;
  let ty2 = ty;
  function totalLine(label, value, bold = false) {
    ensure(6);
    pdf.setFont("helvetica", bold ? "bold" : "normal");
    pdf.setFontSize(bold ? 10.5 : 8.8);
    if (bold && ty2 > ty) {
      // handled by caller
    }
    pdf.setTextColor(...INK);
    pdf.text(label, boxX, ty2);
    pdf.text(value, W - M, ty2, { align: "right" });
    ty2 += bold ? 5 : 4.3;
  }
  totalLine("Subtotal", money(totals.subtotal));
  if (totals.discount > 0) totalLine("Discount", "- " + money(totals.discount));
  if (totals.cgst > 0) totalLine("CGST (" + totals.cgstRate + "%)", money(totals.cgst));
  if (totals.sgst > 0) totalLine("SGST (" + totals.sgstRate + "%)", money(totals.sgst));
  if (totals.igst > 0) totalLine("IGST (" + totals.igstRate + "%)", money(totals.igst));
  pdf.setDrawColor(...INK);
  pdf.setLineWidth(0.5);
  pdf.line(boxX, ty2 - 2, W - M, ty2 - 2);
  ty2 += 1.5;
  totalLine("TOTAL", money(totals.total), true);
  if (!isQuote) {
    if (totals.amountPaid > 0) totalLine("Amount paid", money(totals.amountPaid));
    if (d.paymentStatus !== "paid") totalLine("Balance due", money(totals.balance), true);
  }
  ty = Math.max(ty, ty2);

  // Amount in words (full width box)
  ensure(14);
  const words = "Amount in words: " + amountInWords(totals.total);
  const wordLines = pdf.splitTextToSize(words, W - 2 * M - 8);
  const boxH = 5.5 + wordLines.length * 3.9;
  pdf.setFillColor(255, 251, 224);
  pdf.setDrawColor(240, 220, 99);
  pdf.setLineWidth(0.3);
  pdf.roundedRect(M, ty, W - 2 * M, boxH, 1.6, 1.6, "FD");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(8.6);
  pdf.setTextColor(...INK);
  pdf.text(wordLines, M + 4, ty + 4.8);
  ty += boxH + 5;

  // Info blocks
  function block(label, text) {
    if (!text || !String(text).trim()) return;
    const lines = pdf.splitTextToSize(String(text), W - 2 * M);
    ensure(lines.length * 3.6 + 8);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(7.6);
    pdf.setTextColor(...MUTED);
    pdf.text(label, M, ty);
    ty += 4;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8.6);
    pdf.setTextColor(...INK);
    pdf.text(lines, M, ty);
    ty += lines.length * 3.6 + 4;
  }
  const payLines = [
    s.bankName ? "Bank: " + s.bankName : "",
    s.accountName ? "Account name: " + s.accountName : "",
    s.accountNumber ? "Account number: " + s.accountNumber : "",
    s.ifsc ? "IFSC: " + s.ifsc : "",
    s.upi ? "UPI: " + s.upi : ""
  ].filter(Boolean).join("\n");
  if (payLines) block("PAYMENT DETAILS", payLines);
  block("NOTES", d.notes);
  block("TERMS AND CONDITIONS", d.terms);

  // Footer on every page
  const pages = pdf.internal.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    pdf.setPage(p);
    pdf.setDrawColor(217, 222, 218);
    pdf.setLineWidth(0.2);
    pdf.line(M, H - 13, W - M, H - 13);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7.4);
    pdf.setTextColor(...MUTED);
    pdf.text("Computer generated " + (isQuote ? "quotation" : "invoice") + " - " + String(s.businessName || "Navadurga Electricals"), M, H - 8.5);
    pdf.text("Page " + p + " of " + pages, W - M, H - 8.5, { align: "right" });
  }

  const filename = (number || "document").replace(/[^A-Za-z0-9._-]+/g, "-") + ".pdf";
  pdf.save(filename);
  setMsg("editor-msg", "PDF downloaded: " + filename, true);
}

/* ---------- WhatsApp ---------- */
function shareWhatsApp() {
  const doc = docForForm();
  const totals = calcDocument(doc);
  const phoneRaw = String(doc.customerPhone || "").replace(/[^\d]/g, "");
  if (!phoneRaw) { setMsg("editor-msg", "Enter the customer phone number first."); return; }
  let phone = phoneRaw;
  if (phone.length === 10) phone = "91" + phone;
  else if (phone.length === 11 && phone.startsWith("0")) phone = "91" + phone.slice(1);
  else if (phone.length === 12 && phone.startsWith("91")) phone = phone;
  else if (phone.length === 13 && phone.startsWith("091")) phone = phone.slice(1);
  const isQuote = doc.type === "quotation";
  const number = doc.number || state.nextNumber || "DRAFT";
  const s = state.settings || {};
  const lines = [
    "Hello " + (doc.customerName || "") + ",",
    "",
    (isQuote ? "Quotation " : "Invoice ") + number + " from " + (s.businessName || "Navadurga Electricals") + " is ready.",
    "Amount: " + pdfMoney(totals.total),
    (isQuote ? "Date: " : "Issue date: ") + formatDate(doc.issueDate),
    isQuote ? "" : "Due date: " + formatDate(doc.dueDate),
    isQuote ? "" : "Status: " + (STATUS_LABEL[doc.paymentStatus] || "Unpaid"),
    isQuote ? "" : "Balance due: " + pdfMoney(totals.balance)
  ].filter(l => l !== "");
  const text = lines.join("\n");
  window.open("https://wa.me/" + phone + "?text=" + encodeURIComponent(text), "_blank", "noopener");
}

/* ---------- settings ---------- */
function renderSettings() {
  const s = normalizeSettings(state.settings || {});
  const set = (id, v) => { const el = $(id); if (el) el.value = v ?? ""; };
  const chk = (id, v) => { const el = $(id); if (el) el.checked = !!v; };
  set("s-businessName", s.businessName);
  set("s-address", s.address);
  set("s-phone", s.phone);
  set("s-email", s.email);
  set("s-gstin", s.gstin);
  set("s-bankName", s.bankName);
  set("s-accountName", s.accountName);
  set("s-accountNumber", s.accountNumber);
  set("s-ifsc", s.ifsc);
  set("s-upi", s.upi);
  set("s-invoicePrefix", s.invoicePrefix);
  set("s-quotePrefix", s.quotePrefix);
  chk("s-defaultGstEnabled", s.defaultGstEnabled);
  set("s-defaultGstMode", s.defaultGstMode);
  set("s-defaultCgstRate", s.defaultCgstRate);
  set("s-defaultSgstRate", s.defaultSgstRate);
  set("s-defaultIgstRate", s.defaultIgstRate);
  set("s-defaultNotes", s.defaultNotes);
  set("s-defaultTerms", s.defaultTerms);
  updatePrefixExamples();
}

function collectSettings() {
  const g = id => ($(id) ? $(id).value : "");
  return {
    businessName: g("s-businessName"), address: g("s-address"), phone: g("s-phone"), email: g("s-email"),
    gstin: g("s-gstin"), bankName: g("s-bankName"), accountName: g("s-accountName"),
    accountNumber: g("s-accountNumber"), ifsc: g("s-ifsc"), upi: g("s-upi"),
    invoicePrefix: g("s-invoicePrefix"), quotePrefix: g("s-quotePrefix"),
    defaultGstEnabled: $("s-defaultGstEnabled").checked,
    defaultGstMode: g("s-defaultGstMode"),
    defaultCgstRate: g("s-defaultCgstRate"), defaultSgstRate: g("s-defaultSgstRate"), defaultIgstRate: g("s-defaultIgstRate"),
    defaultNotes: g("s-defaultNotes"), defaultTerms: g("s-defaultTerms")
  };
}

function updatePrefixExamples() {
  if (!$("prefix-example-inv")) return;
  const year = new Date().getFullYear();
  const clean = (v, d) => String(v || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase() || d;
  $("prefix-example-inv").textContent = "Next invoice: " + clean($("s-invoicePrefix").value, "INV") + "-" + year + "-0001";
  $("prefix-example-qt").textContent = "Next quotation: " + clean($("s-quotePrefix").value, "QTN") + "-" + year + "-0001";
}

function resetDefaults() {
  if (!window.confirm("Reset the default settings? Business details and payment details stay the same.")) return;
  const d = normalizeSettings({});
  $("s-invoicePrefix").value = "INV";
  $("s-quotePrefix").value = "QTN";
  $("s-defaultGstEnabled").checked = false;
  $("s-defaultGstMode").value = "cgst_sgst";
  $("s-defaultCgstRate").value = 9;
  $("s-defaultSgstRate").value = 9;
  $("s-defaultIgstRate").value = 18;
  $("s-defaultNotes").value = "";
  $("s-defaultTerms").value = "";
  updatePrefixExamples();
  toast("Defaults reset. Press Save settings to keep them.");
}

async function saveSettings() {
  const checked = validateSettings(collectSettings());
  if (checked.error) {
    setMsg("settings-msg", checked.error);
    const map = { businessName: "s-businessName", address: "s-address", phone: "s-phone", email: "s-email", gstin: "s-gstin" };
    const key = Object.keys(map).find(k => new RegExp(k === "businessName" ? "Business name" : k === "address" ? "address" : k === "phone" ? "phone" : k === "email" ? "email" : "GSTIN", "i").test(checked.error));
    if (key && $(map[key])) { const el = $(map[key]); el.classList.add("invalid"); el.focus(); el.scrollIntoView({ block: "center" }); }
    return;
  }
  for (const el of document.querySelectorAll(".settings-grid .invalid")) el.classList.remove("invalid");
  const btn = $("save-settings");
  setBusy(btn, true, "Saving…", "Save settings");
  try {
    const res = await api("settings", { body: { settings: checked.value } });
    state.settings = normalizeSettings(res.settings);
    renderSettings();
    setMsg("settings-msg", "Settings saved.", true);
    toast("Settings saved.");
    const label = btn.querySelector(".btn-label");
    if (label) {
      setBusy(btn, false, "", "Saved ✓");
      setTimeout(() => { if (state.view === "settings") setBusy(btn, false, "", "Save settings"); }, 1800);
    }
  } catch (err) {
    setMsg("settings-msg", err.message || "Could not save settings.");
  } finally {
    if (!btn.querySelector(".btn-label").textContent.includes("Saved")) setBusy(btn, false, "", "Save settings");
  }
}

/* ---------- events ---------- */
function bind() {
  for (const btn of document.querySelectorAll("[data-nav]")) {
    btn.addEventListener("click", () => {
      if (btn.dataset.nav === "dashboard") { loadList(); showView("dashboard"); }
      else if (btn.dataset.nav === "settings") { renderSettings(); setMsg("settings-msg", ""); showView("settings"); }
    });
  }
  $("logout").addEventListener("click", async () => {
    try { await fetch("/api/admin?action=logout", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: "{}" }); } catch { /* ignore */ }
    location.href = "/admin/";
  });
  $("new-invoice").addEventListener("click", () => startNew("invoice"));
  $("new-quote").addEventListener("click", () => startNew("quotation"));
  if ($("empty-new")) $("empty-new").addEventListener("click", () => startNew("invoice"));
  $("back-to-list").addEventListener("click", () => {
    if (state.dirty && !window.confirm("Leave without saving? Changes will be lost.")) return;
    setDirty(false);
    loadList();
    showView("dashboard");
  });
  for (const b of document.querySelectorAll(".mobile-tabs .tab-btn, .close-preview")) {
    b.addEventListener("click", () => {
      const showPreview = b.dataset.mobileTab === "preview";
      $("view-editor").classList.toggle("show-preview", showPreview);
      for (const t of document.querySelectorAll(".mobile-tabs .tab-btn")) {
        const on = t.dataset.mobileTab === (showPreview ? "preview" : "edit");
        t.classList.toggle("is-on", on);
        t.setAttribute("aria-selected", String(on));
      }
      window.scrollTo(0, 0);
    });
  }
  $("search").addEventListener("input", debouncedList);
  for (const id of ["filter-type", "filter-status", "filter-from", "filter-to"]) $(id).addEventListener("change", loadList);
  $("clear-filters").addEventListener("click", () => {
    $("search").value = ""; $("filter-type").value = ""; $("filter-status").value = ""; $("filter-from").value = ""; $("filter-to").value = "";
    loadList();
  });

  $("docs-body").addEventListener("keydown", e => {
    if (e.key === "Enter" && e.target.matches("tr[data-id]")) { e.preventDefault(); openSaved(e.target.dataset.id); }
  });
  $("docs-body").addEventListener("click", e => {
    const btn = e.target.closest("button[data-act]");
    if (!btn) {
      const tr = e.target.closest("tr[data-id]");
      if (tr) openSaved(tr.dataset.id);
      return;
    }
    const id = btn.dataset.id;
    const row = state.docs.find(d => d.id === id);
    if (btn.dataset.act === "open") openSaved(id);
    else if (btn.dataset.act === "duplicate") {
      (async () => {
        try {
          const res = await api("duplicate", { params: { id }, body: {} });
          toast("Copy created: " + res.document.number);
          loadList();
        } catch (err) { setMsg("dash-msg", err.message || "Could not duplicate."); }
      })();
    } else if (btn.dataset.act === "delete") deleteDoc(id, row && row.number);
  });

  // Form inputs -> state + preview
  const form = $("doc-form");
  form.addEventListener("input", e => {
    if (e.target.closest("#items")) return;
    if (e.target.id === "f-dueDate") state.dueTouched = true;
    if (e.target.closest("#gst-rates")) { syncRatesIntoState(); }
    if (e.target.classList.contains("invalid")) e.target.classList.remove("invalid");
    collectForm();
  });
  form.addEventListener("change", e => {
    if (e.target.name === "gstMode") { syncRatesIntoState(); renderGst(); }
    if (e.target.id === "f-gstEnabled") renderGst();
    if (e.target.id === "f-issueDate" && !state.dueTouched) {
      const v = $("f-issueDate").value;
      if (/^\d{4}-\d{2}-\d{2}$/.test(v)) {
        const d = new Date(v + "T00:00:00");
        d.setDate(d.getDate() + 15);
        $("f-dueDate").value = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      }
    }
    if (e.target.closest("#items")) return;
    collectForm();
  });

  $("items").addEventListener("input", e => {
    const row = e.target.closest("[data-item]");
    if (!row) return;
    const i = Number(row.dataset.item);
    const key = e.target.dataset.k;
    if (!key || !state.doc || !state.doc.items[i]) return;
    state.doc.items[i][key] = e.target.value;
    e.target.classList.remove("invalid");
    updateItemTotals(row, state.doc.items[i]);
    setDirty(true);
    updatePreview();
  });
  $("items").addEventListener("click", e => {
    const btn = e.target.closest("button[data-move]");
    if (!btn) return;
    const row = e.target.closest("[data-item]");
    const i = Number(row.dataset.item);
    const items = state.doc.items;
    const act = btn.dataset.move;
    if (act === "remove") {
      if (items.length === 1) return;
      items.splice(i, 1);
    } else if (act === "up" && i > 0) {
      [items[i - 1], items[i]] = [items[i], items[i - 1]];
    } else if (act === "down" && i < items.length - 1) {
      [items[i + 1], items[i]] = [items[i], items[i + 1]];
    } else return;
    setDirty(true);
    renderItems();
    updatePreview();
  });
  $("add-item").addEventListener("click", () => {
    state.doc.items.push(blankItem());
    setDirty(true);
    renderItems();
    updatePreview();
    const rows = $("items").querySelectorAll("[data-item]");
    const last = rows[rows.length - 1];
    if (last) { const inp = last.querySelector('input[data-k="service"]'); if (inp) inp.focus(); }
  });

  for (const radio of document.querySelectorAll('input[name="paymentStatus"]')) {
    radio.addEventListener("change", () => {
      if (!state.doc) return;
      const st = radio.value;
      if (st !== "partially_paid") $("f-amountPaid").value = "";
      syncPaidField();
      collectForm();
    });
  }
  $("f-amountPaid").addEventListener("input", e => {
    e.target.classList.remove("invalid");
    if (state.doc) state.doc.amountPaid = e.target.value;
    setDirty(true);
    updatePreview();
  });

  $("save-btn").addEventListener("click", saveDoc);
  $("duplicate-btn").addEventListener("click", duplicateDoc);
  $("delete-btn").addEventListener("click", () => deleteDoc(state.editingId, state.doc && state.doc.number));
  for (const id of ["pdf-btn", "pdf-btn-2"]) if ($(id)) $(id).addEventListener("click", generatePdf);
  for (const id of ["print-btn", "print-btn-2"]) if ($(id)) $(id).addEventListener("click", () => window.print());
  for (const id of ["whatsapp-btn", "whatsapp-btn-2"]) if ($(id)) $(id).addEventListener("click", shareWhatsApp);
  $("save-settings").addEventListener("click", saveSettings);
  if ($("reset-defaults")) $("reset-defaults").addEventListener("click", resetDefaults);
  for (const id of ["s-invoicePrefix", "s-quotePrefix"]) if ($(id)) $(id).addEventListener("input", updatePrefixExamples);

  window.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      if (state.view === "editor") { e.preventDefault(); saveDoc(); }
      else if (state.view === "settings") { e.preventDefault(); saveSettings(); }
    }
  });

  window.addEventListener("beforeunload", e => {
    if (state.view === "editor" && state.dirty) { e.preventDefault(); e.returnValue = ""; }
  });
}

async function boot() {
  bind();
  showView("dashboard");
  try {
    const r = await fetch("/api/admin?action=get", { credentials: "same-origin" });
    if (r.ok) { const d = await r.json(); if ($("who") && d.user) $("who").textContent = "Signed in as " + d.user; }
  } catch { /* optional */ }
  try {
    const res = await api("settings");
    state.settings = normalizeSettings(res.settings || {});
  } catch (err) {
    state.settings = normalizeSettings({});
    setMsg("dash-msg", err.message || "Could not load settings.");
  }
  await loadList();
  showView("dashboard");
}

boot();
