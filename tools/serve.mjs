// Minimal static file server for local preview.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

// Local chat key: put GROQ_API_KEY=... in .env.chat.local (never commit this file).
const chatEnv = fileURLToPath(new URL("../.env.chat.local", import.meta.url));
if (existsSync(chatEnv)) {
  for (const line of readFileSync(chatEnv, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const published = process.argv.includes("--dist");
const root = fileURLToPath(new URL(published ? "../dist/" : "../", import.meta.url));
const port = Number(process.env.PORT || 4321);
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8"
};

createServer(async (req, res) => {
  try {
    const requestUrl = new URL(req.url, "http://localhost");
    if (requestUrl.pathname === "/api/chat") {
      const { default: chatHandler } = await import("../api/chat.mjs");
      return chatHandler(req, res);
    }
    let p = decodeURIComponent(requestUrl.pathname);
    if (/^\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.html$/.test(p)) {
      const clean = p.replace(/(?:^|\/)index\.html$/, "/").replace(/\.html$/, "/");
      const source = published ? join(root, clean, "index.html") : join(root, p);
      if ((await stat(source)).isFile()) {
        res.writeHead(308, { Location: clean + requestUrl.search });
        res.end();
        return;
      }
    }
    if (/^\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\/?$/.test(p)) {
      const slug = p.replace(/\/$/, "");
      const mapped = published ? slug + "/index.html" : slug + ".html";
      if ((await stat(join(root, mapped))).isFile()) {
        if (!p.endsWith("/")) {
          res.writeHead(301, { Location: slug + "/" + new URL(req.url, "http://localhost").search });
          res.end();
          return;
        }
        p = mapped;
      }
    }
    let file = normalize(join(root, p));
    if (!file.startsWith(normalize(root))) { res.writeHead(403).end("Forbidden"); return; }
    try { if ((await stat(file)).isDirectory()) file = join(file, "index.html"); } catch { /* ignore */ }
    // Source pages use relative "assets/..." links. Under /about/ or /careers/ the browser asks for /about/assets/...; map that back to /assets/...
    const hasFile = await stat(file).then(s => s.isFile()).catch(() => false);
    if (!hasFile) {
      const i = p.indexOf("/assets/");
      if (i > 0) {
        const alt = normalize(join(root, p.slice(i)));
        if (alt.startsWith(normalize(root)) && await stat(alt).then(s => s.isFile()).catch(() => false)) file = alt;
      }
    }
    const body = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404, { "content-type": "text/html" });
    res.end("<h1>404</h1>");
  }
}).listen(port, "127.0.0.1", () => console.log(`Serving on http://127.0.0.1:${port}`));
