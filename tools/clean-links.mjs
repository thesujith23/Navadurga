// Keep source navigation consistent with the canonical URLs in the sitemap.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('../', import.meta.url));
const site = 'https://www.navadurgaelectricals.com';
const sitemap = readFileSync(join(root, 'sitemap.xml'), 'utf8');
const paths = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => new URL(m[1]).pathname));
for (const path of paths) {
  const file = path === '/' ? 'index.html' : path.slice(1, -1) + '.html';
  const full = join(root, file);
  const html = readFileSync(full, 'utf8').replace(/\bhref="([^"]+\.html(?:[?#][^"]*)?)"/g, (match, href) => {
    if (/^(?:[a-z]+:|\/\/)/i.test(href)) return match;
    const url = new URL(href, site + '/' + file);
    const dest = url.pathname.replace(/(?:^|\/)index\.html$/, '/').replace(/\.html$/, '/');
    assert(paths.has(dest), file + ' links to unknown page ' + dest);
    return 'href="' + dest + url.search + url.hash + '"';
  });
  writeFileSync(full, html);
}

// The export contains directory indexes. Redirect legacy .html URLs explicitly
// even when the corresponding flat HTML files are absent from the deployment.
const configFile = join(root, 'vercel.json');
const config = JSON.parse(readFileSync(configFile, 'utf8'));
config.redirects = [...paths].map(path => ({
  source: path === '/' ? '/index.html' : path.slice(0, -1) + '.html',
  destination: path,
  permanent: true
}));
writeFileSync(configFile, JSON.stringify(config, null, 2) + '\n');
