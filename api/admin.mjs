// Admin API for the careers content. No database: content lives in content/careers.json in GitHub.
import { scryptSync, timingSafeEqual, createHmac } from "node:crypto";

const COOKIE = "nd_admin";
const MAX_AGE = 8 * 60 * 60;
const LIMIT_MAX = 5;
const LIMIT_WINDOW = 15 * 60 * 1000;
const attempts = new Map();
const REPO = process.env.GITHUB_REPO || "thesujith23/Navadurga";
const BRANCH = process.env.GITHUB_BRANCH || "main";
const CONTENT_PATH = process.env.CONTENT_PATH || "content/careers.json";
const API = process.env.GITHUB_API_URL || "https://api.github.com";
const LOCAL_FILE = process.env.ADMIN_LOCAL_FILE || "";

const json = (res, status, data) => {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(JSON.stringify(data));
};

const readBody = req =>
  new Promise((resolve, reject) => {
    if (req.body && typeof req.body === "object") return resolve(req.body);
    let raw = "";
    req.on("data", c => { raw += c; if (raw.length > 200000) { reject(new Error("Body too large")); req.destroy(); } });
    req.on("end", () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch { reject(new Error("Bad JSON body")); } });
    req.on("error", reject);
  });

const cookies = req =>
  Object.fromEntries((req.headers.cookie || "").split(";").map(p => p.trim().split("=")).filter(p => p[0])
    .map(([k, ...v]) => [k, decodeURIComponent(v.join("="))]));

const sign = v => createHmac("sha256", process.env.ADMIN_SESSION_SECRET || "").update(v).digest("base64url");

const makeToken = user => {
  const payload = Buffer.from(JSON.stringify({ u: user, exp: Date.now() + MAX_AGE * 1000 })).toString("base64url");
  return payload + "." + sign(payload);
};

const checkToken = token => {
  if (!token || !process.env.ADMIN_SESSION_SECRET) return null;
  const [payload, mac] = token.split(".");
  if (!payload || !mac) return null;
  const want = sign(payload);
  if (mac.length !== want.length || !timingSafeEqual(Buffer.from(mac), Buffer.from(want))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return data.exp > Date.now() ? data : null;
  } catch { return null; }
};

const passwordOk = (password, stored) => {
  const parts = String(stored || "").split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const want = Buffer.from(parts[2], "hex");
  const got = scryptSync(String(password || ""), Buffer.from(parts[1], "hex"), want.length);
  return want.length === got.length && timingSafeEqual(want, got);
};

const clientIp = req => String(req.headers["x-forwarded-for"] || req.headers["x-real-ip"] ||
  (req.socket && req.socket.remoteAddress) || "local").split(",")[0].trim();

const limited = ip => {
  const entry = attempts.get(ip);
  if (!entry || entry.reset < Date.now()) { attempts.set(ip, { count: 0, reset: Date.now() + LIMIT_WINDOW }); return false; }
  return entry.count >= LIMIT_MAX;
};
const fail = ip => {
  const entry = attempts.get(ip) || { count: 0, reset: Date.now() + LIMIT_WINDOW };
  entry.count++;
  attempts.set(ip, entry);
};

const LIST_FIELDS = {
  roles: [["title", "Job title", 90], ["meta", "Short details", 120]],
  steps: [["title", "Step title", 60], ["text", "Step text", 220]],
  cards: [["title", "Card title", 40], ["text", "Card text", 180]]
};

function listOf(items, fields, min, max) {
  if (!Array.isArray(items) || items.length < min || items.length > max) {
    return { error: "Enter " + min + " to " + max + " items" };
  }
  const out = [];
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const row = {};
    for (const [key, name, len] of fields) {
      const text = String((item && item[key]) ?? "").replace(/\r\n/g, "\n").trim();
      if (!text) return { error: "Item " + (i + 1) + ": " + name + " is empty" };
      if (text.length > len) return { error: "Item " + (i + 1) + ": " + name + " is too long (max " + len + " characters)" };
      row[key] = text;
    }
    out.push(row);
  }
  return { value: out };
}

export function validateCareers(input) {
  if (!input || typeof input !== "object") return { error: "Content is missing" };
  const email = String(input.email || "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return { error: "Enter a valid email address" };
  const out = { email, hero: {}, openings: {}, steps: {}, whyJoin: {}, cta: {} };
  const groups = [
    ["hero", input.hero, [["heading", "Hero heading", 80], ["intro", "Hero intro", 300]]],
    ["openings", input.openings, [["eyebrow", "Open roles label", 40], ["intro", "Open roles intro", 240], ["teamLine", "Second heading line", 60], ["note", "No-match note", 160]]],
    ["steps", input.steps, [["eyebrow", "How to apply label", 40], ["heading", "How to apply heading", 80]]],
    ["whyJoin", input.whyJoin, [["eyebrow", "Why join label", 40], ["heading", "Why join heading", 80]]],
    ["cta", input.cta, [["eyebrow", "Final label", 40], ["heading", "Final heading", 120]]]
  ];
  for (const [section, data, fields] of groups) {
    const source = data && typeof data === "object" ? data : {};
    for (const [key, name, len] of fields) {
      const text = String(source[key] ?? "").replace(/\r\n/g, "\n").trim();
      if (!text && !(section === "openings" && key === "teamLine")) return { error: name + " is empty" };
      if (text.length > len) return { error: name + " is too long (max " + len + " characters)" };
      out[section][key] = text;
    }
  }
  for (const [key, source, min, max] of [
    ["roles", input.openings && input.openings.roles, 1, 20],
    ["steps", input.steps && input.steps.items, 1, 8],
    ["cards", input.whyJoin && input.whyJoin.cards, 1, 12]
  ]) {
    const res = listOf(source, LIST_FIELDS[key], min, max);
    if (res.error) return { error: key[0].toUpperCase() + key.slice(1) + ": " + res.error };
    if (key === "roles") out.openings.roles = res.value;
    if (key === "steps") out.steps.items = res.value;
    if (key === "cards") out.whyJoin.cards = res.value;
  }
  return { value: out };
}

async function github(method, path, body) {
  if (!process.env.GITHUB_TOKEN) throw new Error("Server is missing GITHUB_TOKEN");
  const r = await fetch(API + path, {
    method,
    headers: {
      authorization: "Bearer " + process.env.GITHUB_TOKEN,
      accept: "application/vnd.github+json",
      "x-github-api-version": "2022-11-28",
      "user-agent": "navadurga-admin",
      ...(body ? { "content-type": "application/json" } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error("GitHub: " + (data.message || "request failed (" + r.status + ")"));
  return data;
}

async function loadContent() {
  if (LOCAL_FILE) {
    const { readFileSync, existsSync } = await import("node:fs");
    if (!existsSync(LOCAL_FILE)) return { content: null, sha: null };
    return { content: JSON.parse(readFileSync(LOCAL_FILE, "utf8")), sha: null };
  }
  const data = await github("GET", `/repos/${REPO}/contents/${CONTENT_PATH}?ref=${encodeURIComponent(BRANCH)}`);
  const text = Buffer.from(String(data.content || "").replace(/\n/g, ""), "base64").toString("utf8");
  return { content: JSON.parse(text), sha: data.sha };
}

async function saveContent(content, sha) {
  const text = JSON.stringify(content, null, 2) + "\n";
  if (LOCAL_FILE) {
    const { writeFileSync } = await import("node:fs");
    writeFileSync(LOCAL_FILE, text);
    return { local: true };
  }
  const body = { message: "Update careers page from admin", content: Buffer.from(text, "utf8").toString("base64"), branch: BRANCH };
  if (sha) body.sha = sha;
  const data = await github("PUT", `/repos/${REPO}/contents/${CONTENT_PATH}`, body);
  return { commit: data.commit && data.commit.html_url };
}

export default async function handler(req, res) {
  const url = new URL(req.url || "/", "http://localhost");
  const action = url.searchParams.get("action") || "";
  try {
    if (req.method === "POST" && action === "login") {
      const ip = clientIp(req);
      if (limited(ip)) return json(res, 429, { error: "Too many tries. Wait 15 minutes and try again." });
      const body = await readBody(req);
      const given = Buffer.from(String(body.username || "").trim().slice(0, 80).toLowerCase().padEnd(80));
      const want = Buffer.from(String(process.env.ADMIN_USERNAME || "admin").trim().slice(0, 80).toLowerCase().padEnd(80));
      const userOk = given.length === want.length && timingSafeEqual(given, want);
      const passOk = passwordOk(body.password, process.env.ADMIN_PASSWORD_HASH);
      if (!userOk || !passOk) {
        fail(ip);
        return json(res, 401, { error: "Wrong username or password." });
      }
      attempts.delete(ip);
      const secure = process.env.VERCEL || req.headers["x-forwarded-proto"] === "https" ? "; Secure" : "";
      res.setHeader("set-cookie", `${COOKIE}=${encodeURIComponent(makeToken(want.toString("utf8").trim()))}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${MAX_AGE}${secure}`);
      return json(res, 200, { ok: true });
    }

    if (req.method === "POST" && action === "logout") {
      res.setHeader("set-cookie", `${COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`);
      return json(res, 200, { ok: true });
    }

    const session = checkToken(cookies(req)[COOKIE]);
    if (!session) return json(res, 401, { error: "Please log in again." });

    if (req.method === "GET" && action === "get") {
      const data = await loadContent();
      return json(res, 200, { user: session.u, content: data.content });
    }

    if (req.method === "POST" && action === "save") {
      if (!String(req.headers["content-type"] || "").includes("application/json")) return json(res, 415, { error: "Send JSON." });
      const body = await readBody(req);
      const checked = validateCareers(body.content);
      if (checked.error) return json(res, 400, { error: checked.error });
      const current = await loadContent();
      const saved = await saveContent(checked.value, current.sha);
      return json(res, 200, { ok: true, content: checked.value, ...saved });
    }

    return json(res, 404, { error: "Unknown action." });
  } catch (err) {
    return json(res, 500, { error: err.message || "Server error." });
  }
}
