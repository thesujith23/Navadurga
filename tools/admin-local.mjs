// Local preview of the admin login and editor. Run: node tools/admin-local.mjs
// Needs a .env.admin.local file (copy the values from tools/hash-password.mjs).
// Also serves the website pages on the same port, so "View page" works.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const envFile = join(root, ".env.admin.local");
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
if (!process.env.ADMIN_PASSWORD_HASH || !process.env.ADMIN_SESSION_SECRET) {
  console.error("Missing ADMIN_PASSWORD_HASH or ADMIN_SESSION_SECRET.");
  console.error("Run: node tools/hash-password.mjs");
  console.error("Then save those lines in .env.admin.local (one KEY=value per line).");
  process.exit(1);
}
if (!process.env.ADMIN_LOCAL_FILE) process.env.ADMIN_LOCAL_FILE = join(root, "content", "careers.json");
const chatEnv = join(root, ".env.chat.local");
if (existsSync(chatEnv)) {
  for (const line of readFileSync(chatEnv, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
const billingEnv = join(root, ".env.billing.local");
if (existsSync(billingEnv)) {
  for (const line of readFileSync(billingEnv, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "").trim();
  }
}

const { default: handler } = await import("../api/admin.mjs");
const { checkToken, cookies, COOKIE } = await import("../api/_auth.mjs");
const signedIn = req => !!checkToken(cookies(req)[COOKIE]);
const port = Number(process.env.PORT) || 4400;
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};
const notFound = res => { res.writeHead(404, { "content-type": "text/plain" }); res.end("Not found"); };
const isFile = async f => { try { return (await stat(f)).isFile(); } catch { return false; } };

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname === "/api/admin") {
      // Local only: after a good save, rebuild the pages and chat notes before replying.
      const isSave = req.method === "POST" && url.searchParams.get("action") === "save";
      const end = res.end.bind(res);
      res.end = body => {
        if (isSave && res.statusCode === 200) {
          try {
            execFileSync(process.execPath, [join(root, "tools", "build.mjs")], { cwd: root, stdio: "pipe" });
          } catch (err) {
            console.error("Build after local save failed: " + (err.message || err));
          }
        }
        return end(body);
      };
      return handler(req, res);
    }
    if (url.pathname === "/api/chat") {
      const { default: chatHandler } = await import("../api/chat.mjs");
      return chatHandler(req, res);
    }
    if (url.pathname === "/api/invoices" || url.pathname.startsWith("/api/invoices/")) {
      if (!signedIn(req)) {
        res.writeHead(401, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
        res.end(JSON.stringify({ error: "Please log in again." }));
        return;
      }
      const { default: invoicesHandler } = await import("../api/invoices.mjs");
      return invoicesHandler(req, res);
    }
    let p = decodeURIComponent(url.pathname);

    // Billing area: same protection as the live middleware.
    if (p === "/admin/invoices" || p.startsWith("/admin/invoices/")) {
      if (!signedIn(req)) {
        res.writeHead(307, { Location: "/admin/?next=/admin/invoices/" });
        res.end();
        return;
      }
    }

    // Admin files: only the admin folder.
    if (p === "/admin" || p === "/admin/" || p.startsWith("/admin/")) {
      if (p === "/admin" || p === "/admin/") p = "/admin/index.html";
      if (p === "/admin/invoices" || p === "/admin/invoices/") p = "/admin/invoices/index.html";
      const file = normalize(join(root, p));
      if (!file.startsWith(normalize(join(root, "admin")) + sep)) return notFound(res);
      if (!(await isFile(file))) return notFound(res);
      res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream", "cache-control": "no-store" });
      res.end(await readFile(file));
      return;
    }

    // Website pages: clean URLs, same as tools/serve.mjs. Keep private folders hidden.
    if (/^\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.html$/.test(p)) {
      const clean = p.replace(/(?:^|\/)index\.html$/, "/").replace(/\.html$/, "/");
      if (await isFile(join(root, p))) {
        res.writeHead(308, { Location: clean + url.search });
        res.end();
        return;
      }
    }
    if (/^\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\/?$/.test(p)) {
      const slug = p.replace(/\/$/, "");
      if (await isFile(join(root, slug + ".html"))) {
        if (!p.endsWith("/")) {
          res.writeHead(301, { Location: slug + "/" + url.search });
          res.end();
          return;
        }
        p = slug + ".html";
      }
    }
    if (p === "/") p = "/index.html";
    let file = normalize(join(root, p));
    // Source pages use relative "assets/..." links. Under /careers/ the browser asks for /careers/assets/...; map that back to /assets/...
    if (!(await isFile(file)) && p.indexOf("/assets/") > 0) {
      const alt = normalize(join(root, p.slice(p.indexOf("/assets/"))));
      if (await isFile(alt)) file = alt;
    }
    if (!file.startsWith(normalize(root))) return notFound(res);
    const rel = file.slice(normalize(root).length).replaceAll("\\", "/");
    if (rel.startsWith(".") || /^(content|tools|api|node_modules)\//.test(rel)) return notFound(res);
    if (!(await isFile(file))) return notFound(res);
    res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream", "cache-control": "no-store" });
    res.end(await readFile(file));
  } catch {
    notFound(res);
  }
}).listen(port, "127.0.0.1", () => console.log(`Admin preview: http://127.0.0.1:${port}/admin/  (site pages on http://127.0.0.1:${port}/careers/)  (Ctrl+C to stop)`));
