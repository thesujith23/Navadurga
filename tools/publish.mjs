// Local export only. Read the current HTML, including edits made outside the builder.
import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import assert from "node:assert/strict";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = join(root, "dist");
const site = "https://www.navadurgaelectricals.com";
const read = name => readFileSync(join(root, name), "utf8");
const urls = [...read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
assert(urls.length && new Set(urls).size === urls.length, "Missing or duplicate sitemap entries");
const pages = new Map();
const titles = new Set(), descriptions = new Set();
for (const url of urls) {
  const path = new URL(url).pathname;
  assert(url === site + path && /^\/(?:[a-z0-9-]+\/)*$/.test(path), url);
  const file = path === "/" ? "index.html" : path.slice(1,-1) + ".html";
  const html = read(file);
  assert(html.includes('rel="canonical" href="' + url + '"'), file);
  assert(html.includes('property="og:url" content="' + url + '"'), file);
  const title = html.match(/<title>([^<]+)<\/title>/)[1];
  const description = html.match(/name="description" content="([^"]+)"/)[1];
  assert(!titles.has(title) && !descriptions.has(description), "Duplicate metadata in " + file);
  titles.add(title);
  descriptions.add(description);
  const data = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  if (path !== "/") {
    const trail = data["@graph"].find(item => item["@type"] === "BreadcrumbList");
    assert.equal(trail.itemListElement.at(-1).item, url);
  }
  const rendered = html.replace(/\b(href|src)="([^"]+)"/g, (match, attr, value) => {
    if (/^(?:[a-z]+:|#|\/\/)/i.test(value)) return match;
    const target = new URL(value, site + "/" + file);
    const dest = target.pathname.replace(/(?:^|\/)index\.html$/, "/").replace(/\.html$/, "/");
    if (dest.startsWith("/assets/")) assert(existsSync(join(root,dest)), dest);
    else assert(urls.includes(site + dest), file + " links to " + dest);
    return attr + '="' + dest + target.search + target.hash + '"';
  });
  pages.set(path, rendered);
}
for (const [path, html] of pages) {
  for (const [, dest, id] of html.matchAll(/href="([^":]*)#([^"]+)"/g)) {
    assert(pages.get(dest || path)?.includes('id="' + id + '"'), path + " broken link " + dest + "#" + id);
  }
}
for (const [path, html] of pages) {
  const target = join(out, path, "index.html");
  mkdirSync(dirname(target), {recursive:true});
  writeFileSync(target, html);
}
for (const name of ["assets", "admin", "robots.txt", "sitemap.xml", "vercel.json"]) {
  cpSync(join(root,name),join(out,name),{recursive:true});
}
console.log("Verified and exported " + pages.size + " pages to dist. No files uploaded.");
