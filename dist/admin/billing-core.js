// Shared billing calculations and validation. Used by the browser and the API.
export const GST_MODES = ["cgst_sgst", "igst"];
export const PAY_STATUS = ["unpaid", "partially_paid", "paid"];
export const TYPES = ["invoice", "quotation"];

export const round2 = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

const num = v => {
  if (typeof v === "number") return v;
  const s = String(v ?? "").trim();
  if (!s) return NaN;
  return Number(s);
};

export function defaultSettings() {
  return {
    businessName: "Navadurga Electricals",
    address: "",
    phone: "",
    email: "",
    gstin: "",
    bankName: "",
    accountName: "",
    accountNumber: "",
    ifsc: "",
    upi: "",
    invoicePrefix: "INV",
    quotePrefix: "QTN",
    defaultTerms: "",
    defaultNotes: "",
    defaultGstEnabled: false,
    defaultGstMode: "cgst_sgst",
    defaultCgstRate: 9,
    defaultSgstRate: 9,
    defaultIgstRate: 18
  };
}

export function normalizeSettings(input) {
  const d = defaultSettings();
  const src = input && typeof input === "object" ? input : {};
  const out = {};
  const text = (key, max) => String(src[key] ?? d[key] ?? "").replace(/\r\n/g, "\n").trim().slice(0, max);
  out.businessName = text("businessName", 120);
  out.address = text("address", 500);
  out.phone = text("phone", 40);
  out.email = text("email", 120);
  out.gstin = text("gstin", 20).toUpperCase();
  out.bankName = text("bankName", 120);
  out.accountName = text("accountName", 120);
  out.accountNumber = text("accountNumber", 60);
  out.ifsc = text("ifsc", 20).toUpperCase();
  out.upi = text("upi", 120);
  out.invoicePrefix = (text("invoicePrefix", 12) || "INV").replace(/[^A-Za-z0-9]/g, "").toUpperCase() || "INV";
  out.quotePrefix = (text("quotePrefix", 12) || "QTN").replace(/[^A-Za-z0-9]/g, "").toUpperCase() || "QTN";
  out.defaultTerms = text("defaultTerms", 1500);
  out.defaultNotes = text("defaultNotes", 1500);
  out.defaultGstEnabled = src.defaultGstEnabled === true || src.defaultGstEnabled === "true";
  out.defaultGstMode = GST_MODES.includes(src.defaultGstMode) ? src.defaultGstMode : "cgst_sgst";
  const rate = (v, fallback) => {
    const n = num(v);
    return Number.isFinite(n) && n >= 0 && n <= 100 ? round2(n) : fallback;
  };
  out.defaultCgstRate = rate(src.defaultCgstRate, 9);
  out.defaultSgstRate = rate(src.defaultSgstRate, 9);
  out.defaultIgstRate = rate(src.defaultIgstRate, 18);
  return out;
}

export function validateSettings(input) {
  const out = normalizeSettings(input);
  if (!out.businessName) return { error: "Business name is required." };
  if (!out.address) return { error: "Business address is required." };
  if (!out.phone) return { error: "Business phone is required." };
  if (out.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(out.email)) return { error: "Enter a valid business email." };
  if (out.gstin && !/^[0-9A-Z]{15}$/.test(out.gstin)) return { error: "GSTIN must be 15 letters or numbers." };
  return { value: out };
}

export function calcDocument(doc) {
  const items = Array.isArray(doc && doc.items) ? doc.items : [];
  const lines = items.map(it => {
    const qty = Number(it.qty) || 0;
    const price = Number(it.unitPrice) || 0;
    return {
      service: String(it.service || ""),
      description: String(it.description || ""),
      qty,
      unitPrice: round2(price),
      amount: round2(qty * price)
    };
  });
  const subtotal = round2(lines.reduce((sum, l) => sum + l.amount, 0));
  const rawDiscount = Number(doc && doc.discount);
  const discount = Number.isFinite(rawDiscount) && rawDiscount > 0 ? round2(Math.min(rawDiscount, subtotal)) : 0;
  const taxable = round2(subtotal - discount);
  const gstEnabled = !!(doc && doc.gstEnabled);
  const gstMode = doc && doc.gstMode === "igst" ? "igst" : "cgst_sgst";
  const rateOf = (v) => {
    const n = Number(v);
    return gstEnabled && Number.isFinite(n) && n > 0 ? round2(n) : 0;
  };
  let cgstRate = 0, sgstRate = 0, igstRate = 0;
  if (gstEnabled) {
    if (gstMode === "igst") igstRate = rateOf(doc.igstRate);
    else { cgstRate = rateOf(doc.cgstRate); sgstRate = rateOf(doc.sgstRate); }
  }
  const cgst = round2(taxable * cgstRate / 100);
  const sgst = round2(taxable * sgstRate / 100);
  const igst = round2(taxable * igstRate / 100);
  const tax = round2(cgst + sgst + igst);
  const total = round2(taxable + tax);
  const rawPaid = Number(doc && doc.amountPaid);
  const amountPaid = Number.isFinite(rawPaid) && rawPaid > 0 ? round2(Math.min(rawPaid, total)) : 0;
  const balance = round2(total - amountPaid);
  return { lines, subtotal, discount, taxable, gstEnabled, gstMode, cgstRate, sgstRate, igstRate, cgst, sgst, igst, tax, total, amountPaid, balance };
}

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function two(n) {
  if (n < 20) return ONES[n];
  return TENS[Math.floor(n / 10)] + (n % 10 ? " " + ONES[n % 10] : "");
}

function three(n) {
  const h = Math.floor(n / 100), r = n % 100;
  return (h ? ONES[h] + " Hundred" + (r ? " " : "") : "") + (r ? two(r) : "");
}

export function amountInWords(amount) {
  const value = round2(Math.max(0, Number(amount) || 0));
  const rupees = Math.floor(value);
  const paise = Math.round((value - rupees) * 100);
  if (rupees === 0 && paise === 0) return "Zero Rupees Only";
  const parts = [];
  const crore = Math.floor(rupees / 10000000);
  const lakh = Math.floor((rupees % 10000000) / 100000);
  const thousand = Math.floor((rupees % 100000) / 1000);
  const rest = rupees % 1000;
  if (crore) parts.push(three(crore) + " Crore");
  if (lakh) parts.push(two(lakh) + " Lakh");
  if (thousand) parts.push(two(thousand) + " Thousand");
  if (rest) parts.push(three(rest));
  let text = parts.join(" ") + (rupees ? " Rupees" : "");
  if (paise) text = (text ? text.trim() + " and " : "") + two(paise) + " Paise";
  return text.trim() + " Only";
}

export function makeNumber(prefix, year, seq) {
  return prefix + "-" + year + "-" + String(seq).padStart(4, "0");
}

const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || "")) && !Number.isNaN(Date.parse(String(s) + "T00:00:00Z"));

export function validateDocument(input) {
  if (!input || typeof input !== "object") return { error: "Document is missing." };
  const type = TYPES.includes(input.type) ? input.type : "invoice";
  const text = (key, max, required, label) => {
    const v = String(input[key] ?? "").replace(/\r\n/g, "\n").trim();
    if (required && !v) throw new Error(label + " is required.");
    if (v.length > max) throw new Error(label + " is too long (max " + max + " characters).");
    return v;
  };
  try {
    const customerName = text("customerName", 120, true, "Customer name");
    const customerPhone = text("customerPhone", 30, true, "Customer phone");
    const customerEmail = text("customerEmail", 120, false, "Customer email");
    if (customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) return { error: "Enter a valid customer email." };
    const customerAddress = text("customerAddress", 500, false, "Customer address");
    const issueDate = String(input.issueDate || "").trim();
    if (!isDate(issueDate)) return { error: "Enter a valid issue date." };
    const dueDate = String(input.dueDate || "").trim();
    if (type === "invoice" && !isDate(dueDate)) return { error: "Enter a valid due date." };
    if (dueDate && !isDate(dueDate)) return { error: "Enter a valid due date." };
    if (type === "invoice" && dueDate < issueDate) return { error: "Due date cannot be before the issue date." };
    const notes = text("notes", 1500, false, "Notes");
    const terms = text("terms", 1500, false, "Terms");

    const rawItems = Array.isArray(input.items) ? input.items : [];
    if (rawItems.length < 1) return { error: "Add at least one line item." };
    if (rawItems.length > 40) return { error: "Keep line items to 40 or fewer." };
    const items = [];
    for (let i = 0; i < rawItems.length; i++) {
      const it = rawItems[i] || {};
      const service = String(it.service ?? "").trim();
      if (!service) return { error: "Item " + (i + 1) + ": service name is required." };
      if (service.length > 120) return { error: "Item " + (i + 1) + ": service name is too long." };
      const description = String(it.description ?? "").trim();
      if (description.length > 400) return { error: "Item " + (i + 1) + ": description is too long." };
      const qty = num(it.qty);
      if (!Number.isFinite(qty) || qty <= 0) return { error: "Item " + (i + 1) + ": quantity must be more than 0." };
      if (qty > 100000) return { error: "Item " + (i + 1) + ": quantity is too large." };
      const price = num(it.unitPrice);
      if (!Number.isFinite(price) || price < 0) return { error: "Item " + (i + 1) + ": unit price must be 0 or more." };
      if (price > 100000000) return { error: "Item " + (i + 1) + ": unit price is too large." };
      items.push({ service, description, qty: round2(qty), unitPrice: round2(price) });
    }

    const rawDiscount = input.discount === "" || input.discount == null ? 0 : num(input.discount);
    if (!Number.isFinite(rawDiscount) || rawDiscount < 0) return { error: "Discount must be 0 or more." };
    const subtotal = round2(items.reduce((s, it) => s + it.qty * it.unitPrice, 0));
    if (rawDiscount > subtotal) return { error: "Discount cannot be more than the subtotal." };
    const discount = round2(rawDiscount);

    const gstEnabled = input.gstEnabled === true;
    const gstMode = input.gstMode === "igst" ? "igst" : "cgst_sgst";
    const rate = (v, label) => {
      if (v === "" || v == null) return 0;
      const n = num(v);
      if (!Number.isFinite(n) || n < 0 || n > 100) throw new Error(label + " must be between 0 and 100.");
      return round2(n);
    };
    let cgstRate = 0, sgstRate = 0, igstRate = 0;
    if (gstEnabled) {
      if (gstMode === "igst") igstRate = rate(input.igstRate, "IGST rate");
      else { cgstRate = rate(input.cgstRate, "CGST rate"); sgstRate = rate(input.sgstRate, "SGST rate"); }
    }

    const totals = calcDocument({ items, discount, gstEnabled, gstMode, cgstRate, sgstRate, igstRate });
    let paymentStatus = "unpaid";
    let amountPaid = 0;
    if (type === "invoice") {
      paymentStatus = PAY_STATUS.includes(input.paymentStatus) ? input.paymentStatus : "unpaid";
      if (paymentStatus === "paid") amountPaid = totals.total;
      else if (paymentStatus === "partially_paid") {
        const paid = num(input.amountPaid);
        if (!Number.isFinite(paid) || paid <= 0) return { error: "Enter the amount received for a partially paid invoice." };
        if (paid >= totals.total) return { error: "Amount received must be less than the invoice total. Choose Paid for the full amount." };
        amountPaid = round2(paid);
      }
    }
    return {
      value: {
        type, customerName, customerPhone, customerEmail, customerAddress,
        issueDate, dueDate: dueDate || issueDate,
        items, discount, gstEnabled, gstMode, cgstRate, sgstRate, igstRate,
        notes, terms, paymentStatus, amountPaid
      }
    };
  } catch (err) {
    return { error: err.message || "Check the form." };
  }
}

export function todayISO(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

export function formatINR(n) {
  const v = round2(Number(n) || 0);
  return "₹" + v.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatDate(iso) {
  if (!iso) return "—";
  const parts = String(iso).slice(0, 10).split("-");
  if (parts.length !== 3) return String(iso);
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export const STATUS_LABEL = { unpaid: "Unpaid", partially_paid: "Partially paid", paid: "Paid" };
