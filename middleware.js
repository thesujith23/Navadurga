// Vercel edge middleware: keep the billing area private.
// Checks the same signed nd_admin cookie as the admin login.
const COOKIE = "nd_admin";
const LOGIN = "/admin/?next=/admin/invoices/";

const decode = value => {
  try { return decodeURIComponent(value); } catch { return value; }
};

async function validToken(token) {
  const secret = process.env.ADMIN_SESSION_SECRET || "";
  if (!token || !secret) return false;
  const dot = token.indexOf(".");
  if (dot < 1) return false;
  const payload = token.slice(0, dot);
  const mac = token.slice(dot + 1);
  if (!mac) return false;
  try {
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    const raw = Uint8Array.from(atob(mac.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
    const ok = await crypto.subtle.verify("HMAC", key, raw, new TextEncoder().encode(payload));
    if (!ok) return false;
    const bin = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
    const data = JSON.parse(new TextDecoder().decode(bytes));
    return typeof data.exp === "number" && data.exp > Date.now();
  } catch {
    return false;
  }
}

function readCookie(header, name) {
  const parts = String(header || "").split(";");
  for (const part of parts) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    if (part.slice(0, i).trim() === name) return decode(part.slice(i + 1).trim());
  }
  return "";
}

export default async function middleware(request) {
  const url = new URL(request.url);
  const path = url.pathname;
  const isApi = path === "/api/invoices" || path.startsWith("/api/invoices/");
  const token = readCookie(request.headers.get("cookie"), COOKIE);
  if (await validToken(token)) return;

  if (isApi) {
    return new Response(JSON.stringify({ error: "Please log in again." }), {
      status: 401,
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
    });
  }
  const next = path + url.search;
  const target = "/admin/?next=" + encodeURIComponent(next);
  return Response.redirect(new URL(target, url.origin), 307);
}

export const config = {
  matcher: ["/admin/invoices", "/admin/invoices/:path*", "/api/invoices", "/api/invoices/:path*"]
};
