// Static checks: local links/assets resolve, no duplicate attributes, titles/descriptions present.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const pages = [
  ...readdirSync(root).filter((f) => f.endsWith(".html")),
  ...readdirSync(join(root, "services")).filter((f) => f.endsWith(".html")).map((f) => "services/" + f)
];

let failures = 0;
const report = (ok, msg) => { if (!ok) { failures++; console.log("FAIL " + msg); } };

for (const rel of pages) {
  const file = join(root, rel);
  const html = readFileSync(file, "utf8");
  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || "";
  report(title.length >= 15 && title.length <= 65, `${rel}: title length ${title.length} (target 15-65)`);
  const desc = (html.match(/name="description" content="([^"]*)"/) || [])[1] || "";
  report(desc.length >= 70 && desc.length <= 175, `${rel}: description length ${desc.length} (target 70-175)`);
  report(/rel="canonical"/.test(html), `${rel}: canonical missing`);
  report((html.match(/<h1/g) || []).length === 1, `${rel}: needs exactly one h1`);

  // duplicate class/style attributes on one tag
  const tags = html.match(/<[a-zA-Z][^>]*>/g) || [];
  for (const tag of tags) {
    for (const attr of ["class", "style", "id", "href"]) {
      const n = (tag.match(new RegExp(`\\s${attr}=`, "g")) || []).length;
      report(n <= 1, `${rel}: duplicate ${attr} in ${tag.slice(0, 90)}`);
    }
  }

  // local links
  const refs = [...html.matchAll(/(?:href|src)="([^"]*)"/g)]
    .map((m) => m[1])
    .filter((r) => r && !/^(https?:|mailto:|tel:|data:|\/\/|#|javascript:)/i.test(r))
    .map((r) => r.split("#")[0].split("?")[0]);
  for (const ref of refs) {
    if (!ref) continue;
    const p = ref.startsWith("/") ? ref.slice(1) : "";
    const tries = ref.startsWith("/")
      ? p === "" ? ["index.html"] : p.endsWith("/") ? [p + "index.html", p.slice(0, -1) + ".html"] : [p, p + "/index.html"]
      : [];
    const filePath = ref.startsWith("/") ? tries.map((t) => join(root, t)).find((f) => existsSync(f)) : resolve(dirname(file), ref);
    report(Boolean(filePath && existsSync(filePath)), `${rel}: broken reference ${ref}`);
  }
}
console.log(failures === 0 ? `All ${pages.length} pages passed.` : `${failures} problem(s) found.`);
process.exit(failures ? 1 : 0);
