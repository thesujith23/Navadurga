// Add the electrical contracting landing page to the current HTML output.
// Run after build.mjs or on the current pages after editing them in Freebuff.
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');
const write = (name, content) => writeFileSync(new URL(name, root), content);
const site = 'https://www.navadurgaelectricals.com';
const path = '/electricians-bangalore/';
const url = site + path;
const title = 'Electricians in Bangalore | Navadurga Electricals';
const description = 'Looking for electricians in Bangalore? Navadurga Electricals handles Class I electrical contracting, HT/LT installations, wiring and maintenance. Request a quote.';
const template = read('services/ht-lt.html');
const home = read('index.html');
const schema = html => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
const business = schema(home)['@graph'].find(item => item['@id'] === site + '/#business');
if (!business) throw new Error('Business schema missing from home page');
business.telephone = '+917349034720';
const graph = { '@context': 'https://schema.org', '@graph': [
  business,
  { '@type': 'Service', '@id': url + '#service', name: 'Electrical contracting in Bangalore',
    serviceType: 'Electrical contracting', url, description, provider: { '@id': site + '/#business' },
    areaServed: ['Bengaluru', 'Mangaluru', 'Karkala'] },
  { '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: site + '/' },
    { '@type': 'ListItem', position: 2, name: 'Electrical contractors', item: url }
  ] }
] };
const main = `<main id="main">
<section class="phero">
  <div class="phero__bg" aria-hidden="true"><img src="assets/img/panels.jpg" alt="" width="1248" height="832"></div>
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a><span aria-hidden="true">/</span><span aria-current="page">Electrical contractors</span></nav>
    <h1 data-reveal>Electrical contractors<br>in Bangalore.</h1>
    <p data-reveal>Navadurga Electricals is a Class I electrical contractor based in Nagarabhavi, Bengaluru. We handle electrical installation, testing and maintenance for building and industrial projects.</p>
    <div class="actions"><a class="btn" href="#quote"><span>Request a quote</span></a><a class="btn btn--ghost" href="tel:+917349034720"><span>Call +91 73490 34720</span></a></div>
  </div>
</section>
<section class="section"><div class="wrap split" style="align-items:start">
  <div class="prose">
    <h2>Electricians for building and industrial projects</h2>
    <p>For apartments, commercial buildings and factories, we can discuss the electrical scope from drawings and load requirements through installation and handover. Share the site location and the work you need so our team can confirm availability and prepare a quotation.</p>
    <h3>Electrical services</h3>
    <ul class="ticks">
      <li><a href="services/ht-lt.html">HT/LT electrical contracting</a> for substations, transformers, switchgear and distribution panels.</li>
      <li>Building wiring, cable laying, earthing and electrical testing.</li>
      <li><a href="services/mep-maintenance.html">Electrical and MEP maintenance</a> for planned inspections and building systems.</li>
      <li><a href="services/solar-inverter-installations.html">Solar and inverter installation</a> for rooftop and backup power requirements.</li>
      <li><a href="services/mep-designing.html">MEP design</a> for coordinating electrical and other building services.</li>
    </ul>
    <h2>Where we work</h2>
    <h3>Bengaluru (Bangalore)</h3>
    <p>Our office is in Nagarabhavi. We handle project enquiries across Bengaluru, including areas such as Peenya, Whitefield, Hebbal and Electronic City. Include the building type, site address and any available drawings when requesting a visit.</p>
    <h3>Mangaluru (Mangalore) and Karkala</h3>
    <p>For coastal Karnataka projects, contact our Bengaluru office with the site town, scope and preferred dates. We will confirm crew availability, survey arrangements and any travel charges before scheduling a visit.</p>
    <h2>Before requesting a quote</h2>
    <p>Tell us whether the work is a new installation, an upgrade or maintenance. If available, include the sanctioned load, single-line diagram, bill of quantities and target completion date. For an occupied building, mention any shutdown restrictions.</p>
    <h3>Can I enquire about a small electrical job?</h3>
    <p>Share the details and location first. Our team can confirm whether the work fits our current schedule and scope.</p>
    <p><a href="services.html">Explore all electrical and MEP services</a> or <a href="contact.html">contact our Bengaluru office</a>.</p>
  </div>
  <div class="aside"><h3>Contact Navadurga</h3><ul><li><a href="tel:+917349034720">Call +91 73490 34720</a></li><li><a href="https://wa.me/917349034720" rel="noopener" target="_blank">WhatsApp us</a></li><li><a href="#quote">Request a quote</a></li></ul></div>
</div></section>
${template.match(/<section class="section cta" id="quote">[\s\S]*?<\/section>/)[0].replaceAll('../', '')}
</main>`;
let page = template.replaceAll('../', '');
page = page.replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`)
  .replace(/(<meta name="description" content=")[^"]*(">)/, `$1${description}$2`)
  .replace(/(<meta (?:property="og:title"|name="twitter:title") content=")[^"]*(">)/g, `$1${title}$2`)
  .replace(/(<meta (?:property="og:description"|name="twitter:description") content=")[^"]*(">)/g, `$1${description}$2`)
  .replace(/https:\/\/www\.navadurgaelectricals\.com\/services\/ht-lt\//g, url)
  .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, `<script type="application/ld+json">\n${JSON.stringify(graph, null, 2)}\n</script>`)
  .replace(/<main id="main">[\s\S]*?<\/main>/, main);
write('electricians-bangalore.html', page);

// Add contextual links without regenerating or overwriting unrelated page edits.
for (const [file, href] of [['index.html','electricians-bangalore.html'], ['services.html','electricians-bangalore.html'],
  ['services/ht-lt.html','../electricians-bangalore.html'], ['services/mep-maintenance.html','../electricians-bangalore.html']]) {
  let html = read(file);
  const block = `<!-- local-electrical-link --><p class="form-note"><a href="${href}">Electrical contractors in Bangalore</a> · Services and project enquiries</p><!-- /local-electrical-link -->`;
  if (html.includes('<!-- local-electrical-link -->')) continue;
  const marker = file === 'index.html' ? '<div class="hero__foot">' : '<section class="section cta" id="quote">';
  if (!html.includes(marker)) throw new Error('Link insertion point missing: ' + file);
  html = html.replace(marker, block + '\n' + marker);
  write(file, html);
}
let sitemap = read('sitemap.xml');
if (!sitemap.includes(`<loc>${url}</loc>`)) sitemap = sitemap.replace('</urlset>', `  <url><loc>${url}</loc></url>\n</urlset>`);
write('sitemap.xml', sitemap);
