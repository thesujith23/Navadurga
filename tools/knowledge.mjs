// Build the chatbot knowledge file from the built website pages.
// Run: node tools/knowledge.mjs   (build.mjs runs it at the end too)
// The text is kept compact on purpose: the Groq key has a limit on tokens per minute.
import { readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = join(root, "api", "_knowledge.mjs");

// Marketing blocks already covered by the service pages are left out of Home.
const HOME_DROPS = [
  /<section class="hero"[\s\S]*?<\/section>/i,
  /<div class="marquee[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/i,
  /<section class="section" id="services"[\s\S]*?<\/section>/i,
  /<section class="section" id="work"[\s\S]*?<\/section>/i,
  /<section class="band"[\s\S]*?<\/section>/i,
  /<section class="section reviews"[\s\S]*?<\/section>/i
];

// [section name, file, max characters kept from this page, extra blocks to drop]
const pages = [
  ["Home", "index.html", 1900, HOME_DROPS],
  ...readdirSync(join(root, "services")).filter(f => f.endsWith(".html")).sort()
    .map(f => ["Service: " + f.replace(".html", "").replaceAll("-", " "), "services/" + f, 1600]),
  ["Careers", "careers.html", 1500],
  ["Contact", "contact.html", 1800],
  ["About Navadurga Electricals", "about.html", 1300],
  ["Projects", "projects.html", 420],
  ["Clients", "clients.html", 350],
  ["Terms (quotes, payments, warranty)", "terms-conditions.html", 650]
];

const decode = s => s
  .replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCharCode(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (m, n) => String.fromCharCode(Number(n)))
  .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&mdash;/g, "—").replace(/&ndash;/g, "–").replace(/&hellip;/g, "…")
  .replace(/&rsquo;|&lsquo;/g, "'").replace(/&rdquo;|&ldquo;/g, '"');

// Button labels and menu words carry no facts.
const NOISE = new Set(["get a quote", "scroll", "home", "call +91 73385 91198", "whatsapp us", "email the office",
  "see open roles", "email your cv", "read testimonials", "view our clients", "request a site visit", "capabilities",
  "how we work", "at a glance", "questions", "what we cover", "state reach.", "city crews.", "crews on call",
  "karnataka · service map", "hq bengaluru", "city crews", "project routes", "cities across karnataka",
  "tell us", "the load.", "direct lines", "reach", "the office.", "where we", "reach.", "what you get.", "three steps."]);
// Marketing lines that repeat other facts.
const FLUFF = [/^We aim to be the region/, /^Safety, quality, integrity/, /^We deliver electrical and MEP projects safely/,
  /^That means fewer vendors/, /^Power people\.$/, /^Short chain\.$/];
const keepLine = l => l.length >= 4 && !NOISE.has(l.toLowerCase()) && !FLUFF.some(re => re.test(l));

function textOf(file, drops = []) {
  const raw = readFileSync(join(root, file), "utf8");
  let html = raw;
  const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  if (main) html = main[1];
  html = html
    .replace(/<!-- local-electrical-link -->[\s\S]*?<!-- \/local-electrical-link -->/g, " ")
    .replace(/<div class="form"[\s\S]*?<\/form>\s*<\/div>/gi, " ");
  for (const re of drops) html = html.replace(re, " ");
  html = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<nav class="crumbs"[\s\S]*?<\/nav>/gi, " ")
    .replace(/<section class="section cta"[\s\S]*?<\/section>/gi, " ")
    .replace(/<div class="sticky">[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/gi, " ")
    .replace(/<aside[\s\S]*?<\/aside>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:td|th)>/gi, " · ")
    .replace(/<\/(?:p|h[1-6]|li|tr|div|section|blockquote|figcaption|button|a|span|label|option|title)>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  const lines = decode(html)
    .split(/\n+/)
    .map(l => l.replace(/[ \t\r\f\v]+/g, " ").trim())
    .filter(Boolean);
  // Client names sit in logo alt text, so add them as one line.
  if (file === "clients.html") {
    const names = [...raw.matchAll(/assets\/clients\/[^"]+"[^>]*alt="([^"]+)"/gi)].map(m => decode(m[1]));
    if (names.length) lines.unshift("Companies we have worked with: " + names.join(", "));
  }
  // The big number tiles are split across spans, so add the facts as one line.
  if (file === "index.html") {
    lines.unshift("Key numbers from the website: 10+ years on site, 200+ projects delivered, 100+ repeat clients, 24/7 breakdown line.");
  }
  return lines;
}

const seen = new Set();
const sections = [];
for (const [name, file, budget, drops] of pages) {
  if (!existsSync(join(root, file))) continue;
  const lines = [];
  let used = 0;
  for (const l of textOf(file, drops)) {
    const key = l.toLowerCase();
    if (key.length < 3 || !keepLine(l) || seen.has(key)) continue;
    if (used + l.length + 1 > budget) break;
    seen.add(key);
    lines.push(l);
    used += l.length + 1;
  }
  if (lines.length) sections.push("## " + name + "\n" + lines.join("\n"));
}

const text = "Navadurga Electricals website notes. Facts below come from the public website.\n\n" + sections.join("\n\n");
writeFileSync(out, "// Generated by tools/knowledge.mjs from the built website pages. Do not edit by hand.\nexport default " + JSON.stringify(text) + ";\n");
console.log("Knowledge: " + text.length + " characters from " + sections.length + " pages -> api/_knowledge.mjs");
