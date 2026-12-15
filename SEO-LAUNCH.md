# Navadurga Electricals search launch

## Before replacing the old website

1. In [Search Console](https://search.google.com/search-console), verify the domain property and export the last 90 days of queries and landing pages. Save a copy of the old site and its redirect configuration. Check whether any jobs, forms or application links still depend on the old backend. Keep active routes working.
2. Confirm the Class I licence, project counts, named clients, testimonials, job openings, service areas and quoted response times with the owner. Verify the office pin, phone and WhatsApp numbers. Use the registered address publicly on Maps only if the location qualifies as customer-facing.
3. Freebuff can edit the root HTML and assets. Run `node tools/check.mjs` and `node tools/publish.mjs` after editing. The latter only exports locally. If working in the generator, run `node tools/build.mjs` first. It overwrites generated HTML and the sitemap, so merge direct HTML edits into the templates before rebuilding.
4. Preview with `node tools/serve.mjs --dist`. Publish only the contents of `dist` at the domain root. The host must serve directory index files and permanently redirect old URLs such as `/services/ht-lt` and `/services/ht-lt.html` to `/services/ht-lt/`. Redirect `/index.html` to `/`. Preserve query strings. Consolidate HTTP and non-www on HTTPS www. Do not send all missing pages to the homepage.
5. Verify production URLs against [the sitemap](https://www.navadurgaelectricals.com/sitemap.xml). Check for HTTP 200, correct canonical, working photos, and actual 404s for missing pages. The local preview server is separate from production hosting. Test the enquiry flow with the owner. WhatsApp still requires the visitor to press Send.

## First week

- Submit `sitemap.xml` in Search Console. Inspect the homepage and the two most valuable service pages first. Check Google's selected canonical when data is available. Use the [Rich Results Test](https://search.google.com/test/rich-results) and [PageSpeed Insights](https://pagespeed.web.dev/) on the deployed pages.
- Verify the existing [Google Business Profile](https://business.google.com/). Use the real business name, the closest available primary category, actual services and accurate business hours. Keep emergency availability distinct from office hours. Add recent original site photos with permission. Ask customers for honest reviews after handover and reply to them.
- Use `https://www.navadurgaelectricals.com/?utm_source=google&utm_medium=organic&utm_campaign=business_profile` as the profile website link if campaign reporting is enabled. Record call clicks and WhatsApp opens separately from received enquiries and awarded work.

## Content priorities

Track Bengaluru (Bangalore), Mangaluru (Mangalore) and Karkala separately. Keep Bengaluru as the office location. Confirm which services, site visit fees and response times apply in each city before advertising them. Start with the services overview for coastal Karnataka enquiries. Add a dedicated local page when the business can provide local project evidence, photos and scheduling details specific to that area.

These are search ideas to test, not measured traffic estimates. Use the page that matches the job. Avoid duplicating the same page for each neighbourhood.

| Page | Search intent | Proof to add with permission |
|---|---|---|
| / | Class I electrical contractor Bangalore | Licence details, verified project history and original team photograph |
| /services/ht-lt/ | HT LT electrical contractors Bangalore | Actual transformer capacity, scope, commissioning date and handover record |
| /services/mep-maintenance/ | Electrical AMC Bengaluru | Sample inspection schedule and what a breakdown visit covers |
| /services/solar-inverter-installations/ | Commercial rooftop solar Bengaluru | Installed kW, roof type and measured generation period |
| /services/plumbing/ | Commercial plumbing contractors Bangalore | Pump room installation and pressure testing evidence |
| /services/mep-designing/ | MEP design services Bangalore | Redacted coordinated drawing and an example of a resolved clash |
| /services/facility-management/ | Building facility management Bengaluru | Staffing model and sample monthly report |
| /services/pwd-civil-contractor/ | Civil maintenance contractor Karnataka | Repair scope and before-and-after images |

## Monthly review

Compare the latest 28 days with the previous 28. Record non-brand clicks, impressions, click-through rate and average position by service. Separately record calls answered, WhatsApp enquiries received, qualified quotations and contracts won. For high impressions with low clicks, compare search wording to the title and actual offer. For visits with few enquiries, verify the phone and enquiry path before adding more pages.

References include [Google local ranking guidance](https://support.google.com/business/answer/7091?hl=en), [canonical URLs](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) and [recrawling](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl).
