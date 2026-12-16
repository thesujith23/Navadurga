/* =========================================================
   NAVADURGA ELECTRICALS — "VOLTAGE" page builder
   Writes all static pages from one shell.
   Run: node tools/build.mjs
   ========================================================= */
import { readFileSync, writeFileSync } from "node:fs";
import { STATE_OUTLINE, STATE_LAND, DISTRICTS, NEIGHBOURS, CITIES, ROADS } from "./map-data.mjs";

const SITE = "https://www.navadurgaelectricals.com";
const canonical = path => SITE + (path.endsWith("/") ? path : path + "/");
// Apply the same public URLs to breadcrumbs, service listings and page entities.
function schemaURL(key, value) {
  if ((key === "url" || key === "item") && typeof value === "string" && value.startsWith(SITE + "/")) {
    return canonical(value.slice(SITE.length));
  }
  return value;
}
const WA = "917349034720";
const PH1 = "+91 73385 91198";
const PH2 = "+91 73490 34720";
const TEL1 = "+917338591198";
const TEL2 = "+917349034720";
const EMAIL = "info@navadurgaelectricals.com";
const ADDR = "No. 433, 11th Block, 2nd 'D' Main, Second Stage, Nagarabhavi, Bengaluru 560072";
const GSTIN = "29DWLPS9412J1ZP";
const FONTS =
  "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Instrument+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap";
const WAQ = "https://wa.me/" + WA + "?text=" + encodeURIComponent("Hi Navadurga Electricals, I have a project enquiry.");

/* ---------- icons ---------- */
const P = {
  arrow: '<path d="M7 17L17 7M17 7H8M17 7v9"/>',
  right: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  phone: '<path d="M4 4h4l2 5-2.5 1.5a12 12 0 006 6L15 14l5 2v4a1 1 0 01-1 1A17 17 0 013 5a1 1 0 011-1z"/>',
  wa: '<path d="M21 11.5a8.5 8.5 0 01-12.6 7.4L3 21l2.1-5.4A8.5 8.5 0 1121 11.5z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  pin: '<path d="M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/>',
  pipe: '<path d="M6 4v7a4 4 0 004 4h8M14 11l4 4-4 4"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
  pen: '<path d="M3 20l5-1 10-10-4-4L4 15l-1 5zM14 5l4 4"/>',
  build: '<path d="M4 21V6l8-3 8 3v15M9 21v-6h6v6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/>',
  wall: '<path d="M3 21h18M6 21V8l6-4 6 4v13M10 21v-5h4v5"/>'
};
const ic = (n, w = 2) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">${P[n]}</svg>`;

/* ---------- services ---------- */
const services = [
  {
    slug: "ht-lt",
    process: "We inspect the site and prepare the design for approval. After installation and wiring, we test the system and hand it over to your team.",
    name: "HT / LT electrical",
    tile: "HT / LT<br>electrical",
    line: "Substations · Panels",
    icon: "bolt",
    title: "HT & LT Electrical Contractors in Bangalore | Navadurga",
    desc: "HT and LT electrical contracting in Bengaluru: substations, transformers, switchgear, cabling and panel work to KPTCL and BESCOM standards.",
    h1: "HT and LT<br>electrical.",
    img: "panels.jpg",
    intro: "We install and commission HT/LT substations, transformers, switchgear and distribution panels for factories and commercial buildings in Bengaluru.",
    scope: [
      "HT and LT substation erection, from foundation to energisation",
      "Transformer installation up to 2,500 kVA, oil and dry type",
      "HT switchgear, VCB, ACB, metering and protection relays",
      "LT panels, bus ducts, cable trays and cable laying",
      "Distribution boards and internal wiring for apartment complexes, IT parks and factories",
      "Earthing, lightning protection and earth resistance tests",
      "Coordination with KPTCL, BESCOM and the electrical inspectorate"
    ],
    specs: [["Typical load", "100 kVA to 5 MVA"], ["Project time", "4 to 14 weeks"], ["Testing", "IR, earth, relay and load trials"], ["Documents", "As-built drawings and test reports"]],
    faqs: [
      ["Do you handle KPTCL and BESCOM approvals?", "Yes. We file the application, coordinate the inspection and close the sanction. You get one point of contact for the whole process."],
      ["Can you work inside a running plant?", "Yes. We plan shutdown windows, isolate the work area and use our own safety supervisor for live-plant jobs."],
      ["What documents come at handover?", "Insulation resistance and earth resistance results, relay settings, as-built drawings and a warranty file for each item."]
    ]
  },
  {
    slug: "plumbing",
    process: "We plan the layout and select materials to suit the water supply and drainage requirements. We install concealed or exposed pipes and pressure-test the lines before handover.",
    name: "Plumbing systems",
    tile: "Plumbing<br>systems",
    line: "Water · Drainage",
    icon: "pipe",
    title: "Commercial Plumbing Contractors in Bangalore | Navadurga",
    desc: "Commercial and industrial plumbing in Bengaluru: water supply, drainage, pumping stations and sanitary installation by our own site teams.",
    h1: "Plumbing<br>that holds.",
    img: "plumbing.jpg",
    intro: "Commercial plumbing in Bengaluru for offices, hotels and industrial sites. We install and test water supply lines, drainage systems and pump rooms.",
    scope: [
      "Heavy-duty water supply lines in GI, CPVC and PPR",
      "Soil, waste and storm water drainage with slope checks",
      "Pump rooms, booster sets and overhead tank plumbing",
      "Hydropneumatic pumping systems, reverse osmosis plants and connections to sewage treatment plants",
      "Sanitary ware and fixture installation",
      "Pressure testing and flushing before handover",
      "Leak repair and riser replacement in occupied buildings"
    ],
    specs: [["Building types", "Commercial, industrial, institutional"], ["Materials", "GI, CPVC, PPR, uPVC, CI"], ["Testing", "Pressure and flow tests"], ["Work hours", "Day and night shifts"]],
    faqs: [
      ["Do you replace old risers in occupied buildings?", "Yes. We work floor by floor with planned water cuts so the building stays in use."],
      ["Do you give a warranty on plumbing work?", "Yes. One year on workmanship, plus the manufacturer warranty on pipes and fittings."],
      ["Can you take up plumbing along with electrical work?", "Yes. Most of our clients give us the full MEP package. One team, one schedule."]
    ]
  },
  {
    slug: "mep-maintenance",
    process: "We tag each asset and prepare a maintenance schedule. Routine audits identify faults, and our reports list the repairs and follow-up work needed.",
    name: "MEP maintenance",
    tile: "MEP<br>maintenance",
    line: "AMC · 24/7",
    icon: "gear",
    title: "MEP Maintenance & Electrical AMC in Bangalore | Navadurga",
    desc: "MEP maintenance and AMC in Bengaluru with monthly checks, thermographic scans and 24/7 breakdown support for electrical, plumbing and HVAC.",
    h1: "Maintenance<br>that prevents.",
    img: "maintenance.jpg",
    intro: "Our annual maintenance contracts in Bengaluru cover electrical, plumbing and HVAC systems, with scheduled inspections, thermal scans and breakdown support.",
    scope: [
      "Annual maintenance contracts for electrical, plumbing and HVAC",
      "Monthly preventive checks with a signed checklist",
      "Thermographic scanning of panels and joints",
      "Earth resistance and insulation resistance testing",
      "Spare parts list and stocked critical items",
      "24/7 breakdown callout with a fixed response time"
    ],
    specs: [["Response time", "Under 2 hours for critical AMC breakdowns in Bengaluru"], ["Visits", "Monthly, plus callouts"], ["Reports", "Checklist and photo log"], ["Contract", "Yearly, renewable"]],
    faqs: [
      ["What does an AMC cover?", "Scheduled visits, labour, testing and reports. Spare parts are quoted at cost with your approval."],
      ["How quickly do you respond to critical breakdowns?", "We respond in under two hours for AMC clients in Bengaluru."],
      ["Do you take over buildings maintained by others?", "Yes. We start with a full audit and a snag list, then move to the monthly plan."]
    ]
  },
  {
    slug: "mep-designing",
    process: "We gather your requirements, calculate loads and draft layouts. We check for clashes between building systems before issuing drawings for construction.",
    name: "MEP designing",
    tile: "MEP<br>designing",
    line: "CAD · Load study",
    icon: "pen",
    title: "MEP Design Services in Bangalore | Navadurga",
    desc: "MEP design in Bengaluru: CAD drawings, load schedules, single line diagrams and coordinated layouts ready for approval and pricing.",
    h1: "MEP design<br>that builds.",
    img: "design.jpg",
    intro: "Our Bengaluru MEP design team prepares load calculations, single-line diagrams and coordinated electrical, plumbing and HVAC drawings for construction.",
    scope: [
      "CAD and BIM coordination for plumbing and HVAC, including clash detection and sewage treatment plant integration",
      "Load calculation and sanctioned load application",
      "Single line diagrams and panel schedules",
      "Lighting layout with lux level checks",
      "Cable sizing, routing and voltage drop study",
      "Coordinated electrical, plumbing and HVAC drawings",
      "Bill of quantities with make and rating for each item"
    ],
    specs: [["Deliverables", "CAD drawings, SLD, BOQ"], ["Software", "AutoCAD, DiaLux"], ["Turnaround", "7 to 21 days"], ["Revision", "Two free rounds"]],
    faqs: [
      ["Can you design from an architect's plan?", "Yes. Send the plan and the intended use. We return loads, drawings and a BOQ."],
      ["Do you support approval submissions?", "Yes. We prepare the drawings and data the electrical inspectorate asks for."],
      ["Do you design for existing buildings?", "Yes. We survey the site, measure the present load and design the upgrade."]
    ]
  },
  {
    slug: "facility-management",
    process: "We assess the site at handover, document operating procedures and assign staff. The team monitors equipment and building utilities daily.",
    name: "Facility management",
    tile: "Facility<br>management",
    line: "BMS · Staffing",
    icon: "build",
    title: "MEP Facility Management Services in Bangalore | Navadurga",
    desc: "MEP facility management in Bengaluru: on-site engineers, building management systems, power quality checks and utility upkeep for your building.",
    h1: "Facility<br>management.",
    img: "facility.jpg",
    intro: "We manage building utilities in Bengaluru with on-site engineers, daily equipment checks and monthly reports on energy use and maintenance.",
    scope: [
      "On-site electrical and plumbing engineers",
      "Building management system operation and tuning",
      "Operation of diesel generators, HVAC plants, water and sewage treatment plants and firefighting systems",
      "Power quality and energy use review",
      "Vendor coordination for lifts, DG and fire systems",
      "Housekeeping of plant rooms and utility areas",
      "Monthly management report with cost and uptime data"
    ],
    specs: [["Staffing", "Shift based, 8 to 24 hours"], ["Scope", "Electrical, plumbing, HVAC, civil"], ["Reporting", "Monthly, with dashboards"], ["Contract", "Yearly, with a trial month"]],
    faqs: [
      ["Do you supply the staff or only supervise?", "Both. We can place our own technicians or manage your existing team."],
      ["Can you reduce our power bill?", "Often yes. We check load patterns, power factor and idle running, then report the savings."],
      ["Do you manage multiple sites?", "Yes. One manager, one report, for sites across Bengaluru and Karnataka."]
    ]
  },
  {
    slug: "solar-inverter-installations",
    process: "We assess the roof and power demand, design the system and install the panels and cabling. For grid-connected projects, we coordinate synchronisation and approval.",
    name: "Solar and inverter",
    tile: "Solar and<br>inverter",
    line: "Roof · Net meter",
    icon: "sun",
    title: "Rooftop Solar & Inverter Installation in Bangalore | Navadurga",
    desc: "Turnkey rooftop solar and inverter installation in Bengaluru, with structure, net metering approval and commissioning by one team.",
    h1: "Solar that<br>pays back.",
    img: "solar.jpg",
    intro: "We install rooftop solar panels and inverters in Bengaluru. Choose a grid-connected, off-grid or hybrid system and get help with BESCOM net metering.",
    scope: [
      "Rooftop solar plants from 3 kW to 500 kW",
      "On-grid, off-grid and hybrid systems",
      "Mounting structure, DC cabling and earthing",
      "Inverter, battery and monitoring setup",
      "BESCOM net metering application and approval",
      "Commissioning, performance test and handover"
    ],
    specs: [["System size", "3 kW to 500 kW"], ["Payback", "3 to 5 years"], ["Warranty", "25 years on panels"], ["Approval", "Net metering handled by us"]],
    faqs: [
      ["How much roof space do I need?", "About 100 sq ft per kW. We measure shade and roof strength before we quote."],
      ["Do you handle the net metering process?", "Yes. Application, inspection and meter change, all through our office."],
      ["What happens on a cloudy day?", "Output drops but the grid or battery covers the load. Your building keeps running."]
    ]
  },
  {
    slug: "pwd-civil-contractor",
    process: "We inspect the site, plan maintenance and carry out the repairs. A final quality check confirms that the work meets the agreed scope.",
    name: "PWD civil works",
    tile: "PWD civil<br>works",
    line: "Repair · Waterproof",
    icon: "wall",
    title: "PWD Civil Contractor in Karnataka | Navadurga",
    desc: "PWD civil contracting in Karnataka: building repair, waterproofing, structural upkeep and infrastructure maintenance for government and private sites.",
    h1: "Civil works<br>that stay.",
    img: "civil.jpg",
    intro: "Our civil contracting team handles concrete repairs, waterproofing and infrastructure maintenance for public and private sites across Karnataka.",
    scope: [
      "Maintenance of state highways, urban roads and retaining walls",
      "Building repair and restoration work",
      "Terrace, toilet and basement waterproofing",
      "Structural repair and crack treatment",
      "Compound walls, drains and site infrastructure",
      "Painting, tiling and finishing work",
      "Annual civil maintenance for campuses"
    ],
    specs: [["Clients", "PWD, local bodies, private"], ["Work type", "Repair and new build"], ["Warranty", "Up to 5 years on waterproofing"], ["Site", "Karnataka"]],
    faqs: [
      ["Do you take small repair jobs?", "Yes. A leaking terrace or a damaged wall is a normal job for us."],
      ["Is waterproofing covered by warranty?", "Yes. Up to five years, based on the system you choose."],
      ["Can you work on government sites?", "Yes. We have the registration and the documentation that PWD work needs."]
    ]
  }
];

/* ---------- shared parts ---------- */
// Inline the same vector in each location, with independent gradient IDs.
const brand = readFileSync(new URL("../assets/navadurga.svg", import.meta.url), "utf8").trim();
const brandArt = slot => brand.replaceAll('id="nd-', 'id="' + slot + '-nd-')
  .replaceAll('url(#nd-', 'url(#' + slot + '-nd-');
const logo = (root, slot) => `<a class="logo" href="${root}index.html" aria-label="Navadurga Electricals home">
  ${brandArt(slot)}
</a>`;

const navItems = (root) => [
  ["Home", root + "index.html", "home"],
  ["Services", root + "services.html", "services"],
  ["Projects", root + "projects.html", "projects"],
  ["Clients", root + "clients.html", "clients"],
  ["Gallery", root + "gallery.html", "gallery"],
  ["Testimonials", root + "testimonials.html", "testimonials"],
  ["About", root + "about.html", "about"],
  ["Careers", root + "careers.html", "careers"],
  ["Contact", root + "contact.html", "contact"],
  ["Enquiry", root + "enquiry.html", "enquiry"]
];
const navMainKeys = ["home", "services", "projects", "clients", "about", "contact"];
const navMoreKeys = ["gallery", "testimonials", "careers", "enquiry"];
const chevron = `<svg class="nav__chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;

function header(root, active) {
  const items = navItems(root);
  const link = ([label, href, key]) => `<a href="${href}"${key === active ? ' aria-current="page"' : ""}>${label}</a>`;
  const mainItems = items.filter((i) => navMainKeys.includes(i[2]));
  const moreItems = items.filter((i) => navMoreKeys.includes(i[2]));
  const moreCurrent = moreItems.some((i) => i[2] === active);
  const links = `${mainItems.map(link).join("\n      ")}
      <div class="nav__more">
        <button class="nav__more-btn" type="button" aria-expanded="false" aria-controls="nav-more"${moreCurrent ? ' aria-current="page"' : ""}>More${chevron}</button>
        <div class="nav__more-menu" id="nav-more">
        ${moreItems.map(link).join("\n        ")}
        </div>
      </div>`;
  const mobile = navItems(root)
    .map(([label, href], i) => `<a class="big" href="${href}">${label}<span>${String(i + 1).padStart(2, "0")}</span></a>`)
    .join("\n  ");
  return `<header class="site-header">
  <div class="wrap header-in">
    ${logo(root, "header")}
    <nav class="nav" aria-label="Main">${links}</nav>
    <button class="theme-toggle" type="button" data-theme-toggle aria-label="Switch to dark theme" aria-pressed="true"><svg class="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.6A8.6 8.6 0 1 1 9.4 3.5a7 7 0 0 0 11.1 11.1Z"/></svg><svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4"/></svg></button>
    <div class="head-cta"><a class="btn btn--sm" href="${root}contact.html#quote"><span>Get a quote</span></a></div>
    <button class="burger" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="mobile-menu"><i></i><i></i></button>
  </div>
</header>

<div class="mobile-menu" id="mobile-menu">
  ${mobile}
  <div class="mm-foot">
    <a href="tel:${TEL1}">${PH1}</a>
    <a href="mailto:${EMAIL}">${EMAIL}</a>
    <a class="btn" href="${root}contact.html#quote"><span>Request a site visit</span></a>
  </div>
</div>`;
}

const bar = (root) => `<div class="bar">
  <a href="tel:${TEL1}">${ic("phone")}Call</a>
  <a class="lime" href="${root}contact.html#quote">${ic("arrow")}Quote</a>
  <a href="${WAQ}" rel="noopener" target="_blank">${ic("wa")}WhatsApp</a>
</div>`;

function footer(root) {
  const svc = services
    .map((s) => `<li><a href="${root}services/${s.slug}.html">${s.name}</a></li>`)
    .join("\n          ");
  return `<footer class="footer">
  <div class="wrap">
    <div class="footer__top">
      <div class="footer__brand">
        ${logo(root, "footer")}
        <p>Class I electrical and MEP contractor in Nagarabhavi, Bengaluru. Power, plumbing and facility work across Karnataka since 2014.</p>
        <p class="mono muted mt-2">GSTIN ${GSTIN}</p>
      </div>
      <div>
        <h4>Company</h4>
        <ul>
          <li><a href="${root}services.html">Services</a></li>
          <li><a href="${root}projects.html">Projects</a></li>
          <li><a href="${root}about.html">About</a></li>
          <li><a href="${root}clients.html">Clients</a></li>
          <li><a href="${root}testimonials.html">Testimonials</a></li>
          <li><a href="${root}gallery.html">Gallery</a></li>
          <li><a href="${root}careers.html">Careers</a></li>
          <li><a href="${root}contact.html">Contact</a></li>
          <li><a href="${root}enquiry.html">Project enquiry</a></li>
        </ul>
      </div>
      <div>
        <h4>Services</h4>
        <ul>
          ${svc}
        </ul>
      </div>
      <div>
        <h4>Contact</h4>
        <ul class="footer__contact">
          <li>${ic("pin")}<span>${ADDR}</span></li>
          <li>${ic("phone")}<span><a href="tel:${TEL1}">${PH1}</a><br><a href="tel:${TEL2}">${PH2}</a></span></li>
          <li>${ic("mail")}<span><a href="mailto:${EMAIL}">${EMAIL}</a></span></li>
        </ul>
      </div>
    </div>
    <div class="wordmark" aria-hidden="true">NAVADURGA</div>
    <div class="footer__bottom">
      <span>© <span data-year>2026</span> Navadurga Electricals. All rights reserved.</span>
      <nav aria-label="Legal">
        <a href="${root}privacy-policy.html">Privacy</a>
        <a href="${root}terms-conditions.html">Terms</a>
        <a href="https://www.instagram.com/navadurga712" rel="noopener">Instagram</a>
      </nav>
    </div>
  </div>
</footer>`;
}

function shell(o) {
  const root = o.root || "";
  return `<!DOCTYPE html>
<html lang="en-IN" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${o.title}</title>
<meta name="description" content="${o.desc}">
<link rel="canonical" href="${canonical(o.path)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="#f3f3ed">
<meta name="geo.region" content="IN-KA">
<meta name="geo.placename" content="Bengaluru">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Navadurga Electricals">
<meta property="og:locale" content="en_IN">
<meta property="og:title" content="${o.title}">
<meta property="og:description" content="${o.desc}">
<meta property="og:url" content="${canonical(o.path)}">
<meta property="og:image" content="${SITE}/assets/img/${o.img || "substation.jpg"}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${o.title}">
<meta name="twitter:description" content="${o.desc}">
<meta name="twitter:image" content="${SITE}/assets/img/${o.img || "substation.jpg"}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FONTS}">
<link rel="stylesheet" href="${root}assets/css/style.css">
<link rel="stylesheet" href="${root}assets/css/chat.css">
<link rel="icon" href="${root}assets/favicon.svg" type="image/svg+xml">
<script>try{if(localStorage.getItem("nd-theme")==="dark")document.documentElement.removeAttribute("data-theme")}catch(e){}</script>
<script>if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.classList.add("is-loading")}</script>
<script type="application/ld+json">
${JSON.stringify(o.schema, schemaURL, 2)}
</script>
</head>
<body class="grain">
<div class="loader" aria-hidden="true">
  <div class="loader-in">
    <div class="loader-logo">${brandArt("loader")}</div>
    <span class="loader-bar"><i></i></span>
    <span class="loader-txt">Electrical · MEP · Karnataka</span>
  </div>
</div>
<a class="skip" href="#main">Skip to content</a>
<div class="progress" aria-hidden="true"></div>
${header(root, o.active)}
<main id="main">
${o.body}
</main>
${footer(root)}
${bar(root)}
<script src="${root}assets/js/main.js" defer></script>
<script src="${root}assets/js/chat.js" defer></script>
</body>
</html>
`;
}

/* ---------- schema ---------- */
const business = {
  "@type": "Electrician",
  "@id": SITE + "/#business",
  name: "Navadurga Electricals",
  description:
    "Government authorised Class I electrical and MEP contractor in Bengaluru. HT and LT substations, MEP design, plumbing, solar, facility management and civil works.",
  url: SITE + "/",
  logo: SITE + "/assets/navadurga.svg",
  image: SITE + "/assets/img/substation.jpg",
  telephone: "+917338591198",
  email: EMAIL,
  vatID: GSTIN,
  address: {
    "@type": "PostalAddress",
    streetAddress: "No. 433, 11th Block, 2nd 'D' Main, Second Stage, Nagarabhavi",
    addressLocality: "Bengaluru",
    addressRegion: "Karnataka",
    postalCode: "560072",
    addressCountry: "IN"
  },
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      opens: "09:00",
      closes: "18:00"
    }
  ],
  areaServed: ["Bengaluru", "Mangaluru", "Karkala", "Mysuru", "Tumakuru", "Hassan", "Ramanagara", "Mandya", "Kolar", "Karnataka"].map((n) =>
    ({ "@type": n === "Karnataka" ? "State" : "City", name: n, alternateName: { Bengaluru: "Bangalore", Mangaluru: "Mangalore" }[n] })
  ),
  sameAs: ["https://www.instagram.com/navadurga712"]
};

const crumbs = (trail, root) => ({
  "@type": "BreadcrumbList",
  itemListElement: trail.map((t, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: t[0],
    item: SITE + t[1]
  }))
});

const faqSchema = (faqs) => ({
  "@type": "FAQPage",
  mainEntity: faqs.map(([q, a]) => ({
    "@type": "Question",
    name: q,
    acceptedAnswer: { "@type": "Answer", text: a }
  }))
});

/* ---------- blocks ---------- */
function quoteForm(title, sub, anchor = false) {
  return `<div class="form"${anchor ? ' id="quote"' : ''} data-reveal="scale">
  <h3>${title}</h3>
  <p class="sub">${sub}</p>
  <form data-lead novalidate>
    <div class="form-row">
      <div class="field"><label for="f-name">Name</label><input id="f-name" name="name" type="text" autocomplete="name" required placeholder="Your name"></div>
      <div class="field"><label for="f-phone">Phone</label><input id="f-phone" name="phone" type="tel" autocomplete="tel" required placeholder="10-digit number"></div>
    </div>
    <div class="field"><label for="f-email">Email (optional)</label><input id="f-email" name="email" type="email" autocomplete="email"></div>
    <div class="field"><label for="f-service">Service</label>
      <select id="f-service" name="service" required>
        ${services.map((s) => `<option value="${s.name}">${s.name}</option>`).join("\n        ")}
      </select>
    </div>
    <div class="field"><label for="f-msg">Details</label><textarea id="f-msg" name="message" rows="3" placeholder="Load, site area, timeline"></textarea></div>
    <button class="btn" type="submit"><span>Send on WhatsApp</span>${ic("arrow")}</button>
    <p class="form-note">Or call <a href="tel:${TEL1}">${PH1}</a></p>
    <p class="form-ok" role="status">WhatsApp opened with your enquiry. If it did not open, call ${PH1}.</p>
  </form>
</div>`;
}

function ctaBlock(root) {
  return `<section class="section cta" id="quote">
  <div class="cta__glow" aria-hidden="true"></div>
  <div class="wrap cta__grid">
    <div>
      <p class="eyebrow" data-reveal>Start a project</p>
      <h2 class="mt-2" data-reveal>Tell us the load.<br>We price the job.</h2>
      <p class="lead mt-3" data-reveal>Initial site visits and estimates are generally free. Ask about pricing for a detailed bill of quantities.</p>
      <div class="contact-rows" data-reveal>
        <a href="tel:${TEL1}"><span class="i">${ic("phone", 1.8)}</span><span><small>Call the office</small>${PH1}</span></a>
        <a href="${WAQ}" target="_blank" rel="noopener"><span class="i">${ic("wa", 1.8)}</span><span><small>WhatsApp</small>${PH2}</span></a>
        <a href="mailto:${EMAIL}"><span class="i">${ic("mail", 1.8)}</span><span><small>Email</small>${EMAIL}</span></a>
      </div>
    </div>
    ${quoteForm("Request a quotation", "Send it straight to our WhatsApp desk.")}
  </div>
</section>`;
}

const workItem = (href, img, alt, tag, title, loc) => `<a class="work__item" href="${href}" data-reveal="scale">
        <div class="frame"><img src="${img}" alt="${alt}" width="1248" height="832" loading="lazy"><span class="tag">${tag}</span></div>
        <div class="work__cap"><h3>${title}</h3><span>${loc}</span></div>
      </a>`;

const phero = (root, crumbTrail, h1, intro, img, actions) => `<section class="phero">
  <div class="phero__bg" aria-hidden="true"><img src="${root}assets/img/${img}" alt="" width="1248" height="832"></div>
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb">${crumbTrail
      .map((c, i) =>
        i === crumbTrail.length - 1
          ? `<span aria-current="page">${c[0]}</span>`
          : `<a href="${root + c[1]}">${c[0]}</a><span aria-hidden="true">/</span>`
      )
      .join("")}</nav>
    <h1 data-reveal>${h1}</h1>
    <p data-reveal>${intro}</p>
    <div class="actions" data-reveal>${actions || `<a class="btn" href="#quote"><span>Get a quote</span>${ic("arrow")}</a><a class="btn btn--ghost" href="tel:${TEL1}"><span>Call ${PH1}</span></a>`}</div>
  </div>
</section>`;

function serviceAside(root, current) {
  const other = services
    .filter((s) => s.slug !== current)
    .map((s) => `<li><a href="${s.slug}.html">${s.name}${ic("arrow", 1.6)}</a></li>`)
    .join("\n        ");
  return `<div class="sticky">
      <div class="aside">
        <h3>Talk to us</h3>
        <ul>
          <li><a href="tel:${TEL1}">Call ${PH1}${ic("arrow", 1.6)}</a></li>
          <li><a href="${WAQ}" target="_blank" rel="noopener">WhatsApp ${PH2}${ic("arrow", 1.6)}</a></li>
          <li><a href="mailto:${EMAIL}">Email the office${ic("arrow", 1.6)}</a></li>
        </ul>
      </div>
      <div class="aside">
        <h3>Other services</h3>
        <ul>
        ${other}
        </ul>
      </div>
    </div>`;
}

/* ---------- pages ---------- */
const homeQuestions = [
          ["Are you a government authorised electrical contractor?", "Yes. Navadurga Electricals is a Government Authorised Class I Electrical Contractor. We work to KPTCL and BESCOM standards with licensed supervisors and tested material."],
          ["Which areas of Karnataka do you serve?", "Bengaluru, Mangaluru (Mangalore), Karkala, Mysuru, Tumakuru, Hassan, Ramanagara, Mandya and Kolar. For large packages we mobilise anywhere in Karnataka."],
          ["Do you provide an AMC for buildings?", "Yes. Annual maintenance covers electrical, plumbing, HVAC and fire systems, with monthly checks and 24/7 callout."],
          ["How fast can I get a quotation?", "We respond to enquiries within 24 hours. Share your drawings and site details so we can confirm the quotation timeline."],
          ["Do you handle solar net metering?", "Yes. Turnkey on-grid and off-grid rooftop solar, including structure, inverter, BESCOM net metering approval and commissioning."]
];
const clients = [
  ["infosys","Infosys"],
  ["wipro","Wipro"],
  ["hal","HAL"],
  ["beml","BEML"],
  ["kptcl","KPTCL"],
  ["bel","Bharat Electronics"],
  ["bhel","BHEL"],
  ["lt-construction","L&T Construction"],
  ["embassy","Embassy Group"],
  ["phoenix","Phoenix Group"],
  ["prestige","Prestige Group"],
  ["brigade","Brigade Group"],
  ["karnataka","Government of Karnataka"],
  ["indian-railways","Indian Railways"],
  ["drdo","DRDO"],
  ["biocon","Biocon"]
];
const reviewsSection = () => `<section class="section reviews">
  <div class="wrap">
    <div class="reviews__top">
      <div data-reveal>
        <span class="eyebrow">Client words</span>
        <div class="reviews__count mt-2">
          <span class="v"><span data-count="${clients.length}">${clients.length}</span></span>
          <span class="l">Companies<br>worked with</span>
        </div>
      </div>
      <div class="reviews__stats" data-reveal>
        <div><b>200+</b><span>Projects delivered</span></div>
        <div><b>100+</b><span>Repeat clients</span></div>
        <div><b>10+</b><span>Years on site</span></div>
      </div>
    </div>
    <div class="quote-big">
      <div data-reveal>
        <span class="eyebrow">Client words</span>
        <div class="mt-2"><blockquote>“Excellent service and on-time delivery. Highly professional team!”</blockquote></div>
        <figcaption style="margin-top:1.2rem;font-family:var(--mono);font-size:.58rem;letter-spacing:.18em;text-transform:uppercase;color:var(--muted)">Rakesh Kumar · Project Manager</figcaption>
      </div>
      <div class="quote-side" data-reveal>
        <div><span class="stars">★★★★★</span><p>“Reliable and quality electrical execution. Recommend them for any project.”</p><b>Priya R · Site Engineer</b></div>
        <div><span class="stars">★★★★★</span><p>“Good support and maintenance service. Very satisfied with their work.”</p><b>Anand K · Client</b></div>
        <a class="btn btn--ghost" href="clients.html">View our clients</a>
      </div>
    </div>
    <div class="reviews__clients" data-reveal>
      <div class="reviews__clients-head">
        <p class="eyebrow">Companies we have worked with</p>
        <span class="mono muted">${clients.length} names · industry, utilities &amp; developers</span>
      </div>
      ${logoMarquee}
    </div>
  </div>
</section>`;
const projectPhotos = [
    ["substation.jpg", "66 kV substation", "Mysuru · Industrial", "HT substation"],
    ["solar.jpg", "Rooftop solar plant", "Bengaluru · Commercial", "Solar"],
    ["conduit.jpg", "Plant power distribution", "Tumakuru · Manufacturing", "Electrical"],
    ["engineers.jpg", "Panel testing and handover", "Peenya · Industrial", "Commissioning"],
    ["panels.jpg", "LT panel room", "Whitefield · Office", "Switchgear"],
    ["plumbing.jpg", "Pump room and risers", "Hebbal · Hotel", "Plumbing"],
    ["maintenance.jpg", "Thermal scan round", "Peenya · Plant", "AMC"],
    ["facility.jpg", "Rooftop plant room", "Electronic City · Campus", "Facility"]
  ];

const faqList = questions => `      <div class="faq">
        ${questions
          .map(
            ([q, a]) => `<div class="faq__item">
          <button class="faq__q" type="button">${q}<span class="pm" aria-hidden="true"></span></button>
          <div class="faq__a"><div><p>${a}</p></div></div>
        </div>`
          )
          .join("\n        ")}
      </div>`;

const logoItems = tag => clients.map(([id, name]) =>
  `<${tag} class="c-logo${id === "lt-construction" ? " c-logo--navy" : ""}"><img src="assets/clients/${id}.webp" alt="${name.replaceAll("&", "&amp;")}" decoding="async"></${tag}>`
).join("");
const clientStrip = logoItems("span");
const clientLogos = logoItems("li");
const logoMarquee = `<div class="logo-marquee" role="region" aria-label="Companies we have worked with">
        <div class="logo-marquee__track">
          <ul class="logo-marquee__group">${clientLogos}</ul>
          <ul class="logo-marquee__group" aria-hidden="true">${clientLogos}</ul>
        </div>
      </div>`;

/* Coverage map: real Census 2011 district boundaries and the state outline,
   projected into a 520x340 box (tools/map-geo.mjs -> tools/map-data.mjs). */
const mapCityLabels = {
  Mangaluru: [-8, 4, "end"],
  Karkala: [-9, -5, "end"],
  Hassan: [0, 15, "middle"],
  Mandya: [6, 12, "start"],
  Mysuru: [-12, 11, "end"],
  Tumakuru: [-8, -9, "end"],
  Ramanagara: [40, 11, "start"],
  Kolar: [0, -12, "middle"]
};
const mapPin = ({ name, x, y }, i) => {
  const [dx, dy, anchor] = mapCityLabels[name] || [0, -10, "middle"];
  const leader = name === "Ramanagara"
    ? `<line class="map__leader" x1="6" y1="2.6" x2="37" y2="9.4"/>`
    : "";
  return `<g class="map__pin" transform="translate(${x} ${y})"><g class="map__pinIn" style="--d:${(1.5 + i * 0.09).toFixed(2)}s"><circle class="halo" r="5.5"/><circle class="dot" r="2.6"/>${leader}<text class="map__label" x="${dx}" y="${dy}" text-anchor="${anchor}">${name}</text></g></g>`;
};
const mapHQ = CITIES.find((c) => c.name === "Bengaluru");
const mapWaves = [
  "M112 150 q6 -3 12 0 t12 0",
  "M118 176 q6 -3 12 0 t12 0",
  "M108 206 q5 -3 10 0",
  "M114 280 q6 -3 12 0 t12 0",
  "M138 296 q5 -3 10 0"
];
const mapRoads = ROADS.map(
  (d, i) => `<path id="mapRoad${i}" class="map__road" d="${d}" pathLength="1" style="--d:${(0.95 + i * 0.12).toFixed(2)}s"/>
              <path class="map__route" d="${d}" style="--rd:${(1.55 + i * 0.12).toFixed(2)}s"/>`
).join("\n              ");
const mapCrews = ROADS.map(
  (_, i) => `<circle class="map__crew" r="2.2" style="--d:${(2.05 + i * 0.15).toFixed(2)}s"><animateMotion dur="${[5.6, 4.6, 8.4, 5.2, 7.6][i]}s" begin="${[0.3, 1.4, 2.4, 0.9, 3.0][i]}s" repeatCount="indefinite"><mpath href="#mapRoad${i}"/></animateMotion></circle>`
).join("");
const mapSvg = `<svg class="map" viewBox="0 0 520 340" role="img" aria-labelledby="coverageMapTitle coverageMapDesc">
          <title id="coverageMapTitle">Navadurga Electricals service map of Karnataka</title>
          <desc id="coverageMapDesc">Head office in Bengaluru with crews serving Mangaluru, Karkala, Mysuru, Tumakuru, Hassan, Ramanagara, Mandya and Kolar.</desc>
          <defs>
            <linearGradient id="mapLand" x1="0.15" y1="0" x2="0.9" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".24"/><stop offset=".55" stop-color="var(--accent)" stop-opacity=".11"/><stop offset="1" stop-color="var(--accent)" stop-opacity=".04"/></linearGradient>
            <radialGradient id="mapSea" cx="0.2" cy="0.55" r="0.4"><stop offset="0" stop-color="var(--accent)" stop-opacity=".12"/><stop offset=".55" stop-color="var(--accent)" stop-opacity=".055"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></radialGradient>
            <clipPath id="mapClip"><rect x="0" y="0" width="520" height="340"/></clipPath>
          </defs>
          <g clip-path="url(#mapClip)">
            <rect class="map__water" x="0" y="0" width="520" height="340" fill="url(#mapSea)" aria-hidden="true"/>
            <g class="map__waves" aria-hidden="true">${mapWaves.map((d) => `<path class="map__wave" d="${d}"/>`).join("")}</g>
            <text class="map__sea-label" transform="rotate(-68 150 214)" x="150" y="214">ARABIAN SEA</text>
            <path class="map__neighbours" d="${NEIGHBOURS}" aria-hidden="true"/>
            <path class="map__coast" d="${STATE_OUTLINE}" aria-hidden="true"/>
            <path class="map__land" d="${STATE_LAND}" fill-rule="evenodd" aria-hidden="true"/>
            <path class="map__districts" d="${DISTRICTS}" aria-hidden="true"/>
            <path class="map__border" d="${STATE_OUTLINE}" pathLength="1" aria-hidden="true"/>
            <g class="map__routes" aria-hidden="true">
              ${mapRoads}
            </g>
            <g class="map__crews" aria-hidden="true">${mapCrews}</g>
            <g class="map__scale" aria-hidden="true"><line x1="430" y1="322" x2="464.7" y2="322"/><line x1="430" y1="318" x2="430" y2="326"/><line x1="464.7" y1="318" x2="464.7" y2="326"/><text x="447" y="312" text-anchor="middle">100 km</text></g>
            <g class="map__compass" aria-hidden="true"><circle cx="470" cy="70" r="15"/><path d="M470 58l4.5 12h-9z" fill="currentColor"/><text x="470" y="96" text-anchor="middle">N</text></g>
          </g>
          <g class="map__pins">${CITIES.filter((c) => c.name !== "Bengaluru").map(mapPin).join("")}
            <g class="map__hq" transform="translate(${mapHQ.x} ${mapHQ.y})"><g class="map__hqIn" style="--d:2.32s">
              <circle class="map__ping" r="11"/>
              <circle class="map__hqbg" r="10.5"/>
              <g transform="translate(-6.7 -6.7) scale(0.335)" aria-hidden="true"><rect x="0.7" y="0.7" width="38.6" height="38.6" fill="none" stroke="rgba(244,246,241,0.28)"/><path d="M11.5 29.5V10.5L28.5 29.5V10.5" fill="none" stroke="#ffe500" stroke-width="3.4"/><rect x="26" y="26" width="4" height="4" fill="#ffe500"/></g>
              <text class="map__label map__label--hq" x="19" y="4" text-anchor="start">BENGALURU · HQ</text>
            </g></g>
          </g>
        </svg>`;

const contactQuestions = [
  ["Is there a fee for a site visit or estimate?", "Initial visits and preliminary estimates are generally free. A detailed bill of quantities (BOQ) may carry a fee, which we credit against the final project cost."],
  ["How quickly do you respond to an emergency?", "For critical breakdowns in Bengaluru, our response time for annual maintenance contract (AMC) clients is under two hours. Call the office number for emergency support."],
  ["How do I request a site visit in Mangalore or Karkala?", "Send your site location, the work required and your preferred dates to our Bengaluru office. We’ll confirm availability and any travel charges before scheduling a visit."],
  ["Do you work outside Karnataka?", "Yes. Most of our work is in Karnataka. We also take on large commercial and industrial projects across South India."],
  ["What warranty do you offer?", "Our standard defect liability period for workmanship is one year. Materials carry the manufacturer’s warranty."]
];

function homePage() {
  const tile = (s, i) => `<a class="tile" href="services/${s.slug}.html" data-reveal>
      <img class="tile__photo" src="assets/img/${s.img}" alt="" width="1248" height="832" loading="lazy">
      <span class="no">0${i + 1}</span>
      ${ic("arrow")}
      <h3>${s.tile}</h3>
      <span class="line">${s.line}</span>
    </a>`;
  const shot = (file, alt, cap) => `<a class="tile tile--img" href="projects.html" data-reveal>
      <img src="assets/img/${file}" alt="${alt}" width="1248" height="832" loading="lazy">
      <span class="cap mono">${cap}</span>
    </a>`;
  const tileData = [
    tile(services[0], 0),
    tile(services[1], 1),
    shot("engineers.jpg", "Navadurga Electricals engineers at a switchgear panel in Bengaluru", "Our team on site →"),
    tile(services[2], 2),
    tile(services[3], 3),
    tile(services[4], 4),
    tile(services[5], 5),
    tile(services[6], 6),
  ].join("\n    ");

  const body = `
<section class="hero">
  <div class="hero__glow" aria-hidden="true"></div>
  <div class="hero__lines" aria-hidden="true"></div>
  <div class="hero__scene"><canvas data-scene aria-hidden="true"></canvas></div>
  <div class="hero__badges" aria-hidden="true">
    <span class="b"><b>Class I</b> licensed</span>
    <span class="b"><b>200+</b> projects</span>
    <span class="b"><b>24/7</b> support</span>
  </div>
  <div class="wrap">
    <div class="hero__meta">
      <span class="chip"><i class="dot" aria-hidden="true"></i>Bengaluru · Karnataka</span>
      <span class="chip">Mangalore · Karkala</span>
      <span class="chip">Since 2014</span>
    </div>
    <h1>
      <span class="line"><span>Power</span></span>
      <span class="line"><span class="stroke">that</span></span>
      <span class="line"><span class="fill">lasts.</span></span>
    </h1>
    <div class="hero__foot">
      <p>Class I electrical and MEP contractors in Bengaluru for substations, solar and building maintenance.</p>
      <div class="hero__actions">
        <a class="btn" href="#quote"><span>Get a quote</span>${ic("arrow")}</a>
        <a class="btn btn--ghost" href="tel:${TEL1}"><span>Call ${PH1}</span></a>
      </div>
    </div>
  </div>
  <span class="scroll-cue">Scroll</span>
</section>

<div class="marquee marquee--clients" aria-label="Clients">
  <div class="marquee__track">
    <div class="marquee__group">${clientStrip}</div>
    <div class="marquee__group" aria-hidden="true">${clientStrip}</div>
  </div>
</div>

<section class="section" id="services">
  <div class="wrap">
    <div class="head">
      <div>
        <p class="eyebrow" data-reveal>Capabilities</p>
        <h2 class="h2" data-reveal>Seven trades.<br>One team.</h2>
      </div>
      <p data-reveal>Design, install, test and maintain. One contract, one accountable team, one set of documents.</p>
    </div>
    <div class="tiles">
    ${tileData}
    </div>
  </div>
</section>

<section class="section section--tight panel">
  <div class="wrap">
    <div class="stats">
      <div class="st" data-reveal><span class="v"><span data-count="10">10</span><i>+</i></span><span class="l">Years on site</span></div>
      <div class="st" data-reveal><span class="v"><span data-count="200">200</span><i>+</i></span><span class="l">Projects delivered</span></div>
      <div class="st" data-reveal><span class="v"><span data-count="100">100</span><i>+</i></span><span class="l">Repeat clients</span></div>
      <div class="st" data-reveal><span class="v">24<i>/7</i></span><span class="l">Breakdown line</span></div>
    </div>
  </div>
</section>

<section class="section" id="work">
  <div class="wrap">
    <div class="head">
      <div>
        <p class="eyebrow" data-reveal>Selected work</p>
        <h2 class="h2" data-reveal>Built. Tested.<br>Live.</h2>
      </div>
      <p data-reveal>Substations, plants and rooftops across Karnataka. Every handover includes test reports and as-built drawings.</p>
    </div>
    <div class="work">
      <div class="work__row work__row--3">
        ${workItem("projects.html", "assets/img/substation.jpg", "66 kV HT substation and transformer yard built by Navadurga Electricals", "HT substation", "66 kV substation", "Mysuru")}
        ${workItem("projects.html", "assets/img/solar.jpg", "Rooftop solar plant on a commercial building in Bengaluru", "Solar", "Rooftop solar", "Bengaluru")}
      </div>
      <div class="work__row work__row--2">
        ${workItem("projects.html", "assets/img/conduit.jpg", "Industrial cable tray and conduit installation in a factory", "Electrical", "Plant distribution", "Tumakuru")}
        ${workItem("projects.html", "assets/img/engineers.jpg", "Testing and commissioning team at a switchgear panel", "Commissioning", "Panel testing", "Peenya")}
      </div>
    </div>
    <div class="tac mt-4"><a class="btn btn--ghost" href="projects.html"><span>See all projects</span>${ic("arrow")}</a></div>
  </div>
</section>

<section class="section panel">
  <div class="wrap">
    <div class="head">
      <div>
        <p class="eyebrow" data-reveal>How we work</p>
        <h2 class="h2" data-reveal>Four steps.<br>No surprises.</h2>
      </div>
      <p data-reveal>You know the next step and the cost before we start. No hidden variations.</p>
    </div>
    <div class="steps">
      <div class="step" data-reveal><span class="n">01</span><h3>Site visit</h3><p>We measure the load, check the supply and photograph the constraints.</p></div>
      <div class="step" data-reveal><span class="n">02</span><h3>Design and quote</h3><p>Drawings, single line diagram and an itemised price with make and rating.</p></div>
      <div class="step" data-reveal><span class="n">03</span><h3>Build</h3><p>Our own supervisors, daily reports and safety briefings on site.</p></div>
      <div class="step" data-reveal><span class="n">04</span><h3>Test and hand over</h3><p>Load trials, test certificates, as-built drawings and warranty files.</p></div>
    </div>
  </div>
</section>

<section class="band">
  <img src="assets/img/facility.jpg" alt="Rooftop plant room with chillers, ducts and pumps maintained by Navadurga Electricals" width="1248" height="832" loading="lazy">
  <div class="wrap band__cap">
    <p class="eyebrow">On site</p>
    <h2 class="h2 mt-2">200+ jobs.<br>No shortcuts.</h2>
    <p class="band__note">From a 3 kW rooftop to a 5 MVA substation.</p>
  </div>
</section>

${reviewsSection()}

<section class="section panel coverage" id="coverage">
  <div class="wrap">
    <div class="head">
      <div>
        <p class="eyebrow" data-reveal>Coverage</p>
        <h2 class="h2 mt-2" data-reveal>City crews.<br>State reach.</h2>
      </div>
      <p data-reveal>We serve Bengaluru (Bangalore), Mangaluru (Mangalore) and Karkala for electrical and MEP projects. Our Bengaluru office also handles enquiries from across Karnataka.</p>
    </div>
    <div class="coverage__stage">
      <div class="map-card" data-reveal>
        <div class="map-card__top">
          <span class="mono">Karnataka · service map</span>
          <span class="map-card__live"><i aria-hidden="true"></i>Crews on call</span>
        </div>
        ${mapSvg}
        <div class="map-card__foot">
          <span><i class="map__key map__key--hq" aria-hidden="true"></i>HQ Bengaluru</span>
          <span><i class="map__key map__key--city" aria-hidden="true"></i>City crews</span>
          <span><i class="map__key map__key--route" aria-hidden="true"></i>Project routes</span>
        </div>
      </div>
      <div class="coverage__strip" data-reveal>
        <div class="coverage__hq">
          <span class="coverage__logo" aria-hidden="true"><svg viewBox="0 0 40 40" fill="none"><rect x="0.7" y="0.7" width="38.6" height="38.6" stroke="currentColor" stroke-opacity="0.25"/><path d="M11.5 29.5V10.5L28.5 29.5V10.5" stroke="#ffe500" stroke-width="2.4"/><rect x="26" y="26" width="4" height="4" fill="#ffe500"/></svg></span>
          <div><b>Head office</b><span>Nagarabhavi, Bengaluru 560072</span></div>
        </div>
        <div class="coverage__nums">
          <div><span class="n">09</span><span class="l">Cities across Karnataka</span></div>
          <div><span class="n">24/7</span><span class="l">Breakdown line</span></div>
        </div>
      </div>
      <div class="coverage__crews" data-reveal>
        <h3>Bengaluru crews</h3>
        <ul class="areas">
          <li>Nagarabhavi</li><li>Rajajinagar</li><li>Yeshwanthpur</li><li>Peenya</li><li>Hebbal</li><li>Whitefield</li><li>Electronic City</li><li>Bommasandra</li><li>Devanahalli</li>
        </ul>
      </div>
      <div class="tac" data-reveal><a class="arrow-link" href="contact.html">Request a site visit ${ic("arrow", 1.6)}</a></div>
    </div>
  </div>
</section>

<section class="section"><div class="wrap split"><h2 class="h2">FAQs</h2><div>${faqList(homeQuestions)}</div></div></section>

${ctaBlock("")}`;

  return shell({
    title: "Electrical & MEP Contractors in Bangalore | Navadurga Electricals",
    desc: "Class I electrical and MEP contractors serving Bengaluru, Mangalore and Karkala. Request a quote for HT/LT installations, plumbing, solar or maintenance.",
    path: "/",
    img: "substation.jpg",
    root: "",
    active: "home",
    body,
    schema: {
      "@context": "https://schema.org",
      "@graph": [
        business,
        {
          "@type": "WebSite",
          "@id": SITE + "/#website",
          url: SITE + "/",
          name: "Navadurga Electricals",
          publisher: { "@id": SITE + "/#business" },
          inLanguage: "en-IN"
        },
        faqSchema(homeQuestions)

      ]
    }
  });
}

function servicesPage() {
  const rows = services
    .map(
      (s, i) => `<a class="row" href="services/${s.slug}.html" data-reveal>
      <span class="no">0${i + 1}</span>
      <h2>${s.name}</h2>
      <p>${s.line}</p>
      <span class="go">${ic("arrow", 1.8)}</span>
    </a>`
    )
    .join("\n    ");

  const body = `
${phero(
    "",
    [
      ["Home", "index.html"],
      ["Services", "services.html"]
    ], "Seven trades.<br>One team.", "Explore electrical, plumbing, solar and MEP services for projects in Bengaluru, Mangaluru (Mangalore) and Karkala.", "hero-services.jpg")}

<section class="section">
  <div class="wrap">
    <div class="rows">
    ${rows}
    </div>
  </div>
</section>

<section class="section section--tight panel">
  <div class="wrap">
    <div class="stats">
      <div class="st" data-reveal><span class="v"><span data-count="10">10</span><i>+</i></span><span class="l">Years on site</span></div>
      <div class="st" data-reveal><span class="v"><span data-count="200">200</span><i>+</i></span><span class="l">Projects delivered</span></div>
      <div class="st" data-reveal><span class="v"><span data-count="100">100</span><i>+</i></span><span class="l">Repeat clients</span></div>
      <div class="st" data-reveal><span class="v">48<i>h</i></span><span class="l">Quote turnaround</span></div>
    </div>
  </div>
</section>

${ctaBlock("")}`;

  return shell({
    title: "Electrical & MEP Services in Bangalore, Mangalore and Karkala",
    desc: "Navadurga Electricals handles HT/LT installations, MEP design, plumbing, maintenance, solar and civil works in Bengaluru, Mangaluru and Karkala.",
    path: "/services",
    img: "engineers.jpg",
    active: "services",
    body,
    schema: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebPage",
          name: "Electrical and MEP services",
          url: SITE + "/services",
          isPartOf: { "@id": SITE + "/#website" },
          about: { "@id": SITE + "/#business" }
        },
        crumbs([["Home", "/"], ["Services", "/services"]], ""),
        {
          "@type": "ItemList",
          itemListElement: services.map((s, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: s.name,
            url: SITE + "/services/" + s.slug
          }))
        }
      ]
    }
  });
}

function servicePage(s) {
  const body = `
${phero(
    "../",
    [
      ["Home", "index.html"],
      ["Services", "services.html"],
      [s.name, "services/" + s.slug + ".html"]
    ],
    s.h1,
    s.intro,
    "hero-" + s.slug + ".jpg",
    `<a class="btn" href="#quote"><span>Get a quote</span>${ic("arrow")}</a><a class="btn btn--ghost" href="${WAQ}" target="_blank" rel="noopener"><span>WhatsApp us</span></a>`
  )}

<section class="section">
  <div class="wrap split" style="align-items:start">
    <div class="prose" data-reveal>
      <h2>What we cover</h2>
      <ul class="ticks">
        ${s.scope.map((b) => `<li>${b}</li>`).join("\n        ")}
      </ul>
      <h3>How we work</h3>
      <p>${s.process}</p>
      <h3>At a glance</h3>
      <table class="spec">
        <tbody>
        <tr><th scope="row">Project locations</th><td>Bengaluru, Mangaluru (Mangalore), Karkala and other areas in Karnataka</td></tr>
        ${s.specs.map(([k, v]) => `<tr><th scope="row">${k}</th><td>${v}</td></tr>`).join("\n        ")}
        </tbody>
      </table>
      <h2>Questions</h2>
      ${faqList(s.faqs)}

    </div>
    ${serviceAside("", s.slug)}
  </div>
</section>

${ctaBlock("")}`;

  return shell({
    title: s.title,
    desc: s.desc,
    path: "/services/" + s.slug,
    img: s.img,
    root: "../",
    active: "services",
    body,
    schema: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Service",
          "@id": canonical("/services/" + s.slug) + "#service",
          name: s.name,
          serviceType: s.name,
          description: s.desc,
          url: SITE + "/services/" + s.slug,
          provider: { "@type": "Electrician", "@id": SITE + "/#business", name: business.name, url: business.url, address: business.address, telephone: business.telephone },
          areaServed: business.areaServed
        },
        crumbs(
          [
            ["Home", "/"],
            ["Services", "/services"],
            [s.name, "/services/" + s.slug]
          ],
          "../"
        ),
        faqSchema(s.faqs)
      ]
    }
  });
}


function projectsPage() {

  const grid = projectPhotos.map(([img, name, loc, tag]) =>
    workItem("#quote", "assets/img/" + img, name + " by Navadurga Electricals", tag, name, loc)
  );

  const body = `
${phero("", [["Home", "index.html"], ["Projects", "projects.html"]], "Proof,<br>on site.", "Substations, plants, rooftops and plant rooms. Each job closed with test reports and as-built drawings.", "hero-projects.jpg")}

<section class="section">
  <div class="wrap">
    <div class="work">
      <div class="work__row work__row--2">
        ${grid.slice(0, 2).join("\n        ")}
      </div>
      <div class="work__row work__row--2">
        ${grid.slice(2, 4).join("\n        ")}
      </div>
      <div class="work__row work__row--2">
        ${grid.slice(4, 6).join("\n        ")}
      </div>
      <div class="work__row work__row--2">
        ${grid.slice(6).join("\n        ")}
      </div>
    </div>
  </div>
</section>

<section class="section panel">
  <div class="wrap">
    <div class="head">
      <div>
        <p class="eyebrow" data-reveal>Sectors</p>
        <h2 class="h2" data-reveal>Where we<br>work.</h2>
      </div>
      <p data-reveal>Commercial towers, factories, institutions and apartment blocks. Same standards on every site.</p>
    </div>
    <div class="tiles">
      <div class="tile" data-reveal><img class="tile__photo" src="assets/img/sector-commercial.jpg" alt="" width="1248" height="832" loading="lazy"><span class="no">01</span><h3>Commercial<br>buildings</h3><span class="line">Offices · Retail</span></div>
      <div class="tile" data-reveal><img class="tile__photo" src="assets/img/sector-industrial.jpg" alt="" width="1248" height="832" loading="lazy"><span class="no">02</span><h3>Industrial<br>units</h3><span class="line">Plants · Warehouses</span></div>
      <div class="tile" data-reveal><img class="tile__photo" src="assets/img/sector-institution.jpg" alt="" width="1248" height="832" loading="lazy"><span class="no">03</span><h3>Institutions</h3><span class="line">Schools · Hospitals</span></div>
      <div class="tile" data-reveal><img class="tile__photo" src="assets/img/sector-apartments.jpg" alt="" width="1248" height="832" loading="lazy"><span class="no">04</span><h3>Apartments</h3><span class="line">Towers · Villas</span></div>
    </div>
  </div>
</section>

${ctaBlock("")}`;

  return shell({
    title: "Electrical & MEP Projects in Karnataka | Navadurga Electricals",
    desc: "See HT substations, rooftop solar plants and industrial power work delivered by Navadurga Electricals across Bengaluru and Karnataka.",
    path: "/projects",
    img: "conduit.jpg",
    active: "projects",
    body,
    schema: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "CollectionPage",
          name: "Projects",
          url: SITE + "/projects",
          isPartOf: { "@id": SITE + "/#website" }
        },
        crumbs([["Home", "/"], ["Projects", "/projects"]], "")
      ]
    }
  });
}

function aboutPage() {
  const team = [
    ["mithun", "Mr. Chethan", "Chief Executive Officer", "Leads company operations, client relationships and project delivery."],
    ["technical-director", "Mr. Naveen Kumar", "Technical Director", "Oversees engineering design, testing and technical standards."],
    ["chethan", "Mr. Mithun", "Managing Director", "Provides overall business direction and oversees strategic planning."]
  ];
  const body = `
${phero("", [["Home", "index.html"], ["About", "about.html"]], "Power people.<br>Since 2014.", "A Class I electrical and MEP contractor from Nagarabhavi, Bengaluru. Our own engineers, our own supervisors, one line of accountability.", "hero-about.jpg")}

<section class="section">
  <div class="wrap split">
    <div>
      <p class="eyebrow" data-reveal>Who we are</p>
      <h2 class="h2 mt-2" data-reveal>One name on<br>the door.</h2>
      <div class="lead mt-3" data-reveal>
        <p>We take a building from load calculation to energisation, then keep it running. Electrical, plumbing, solar and civil work sit under one contract.</p>
        <p>That means fewer vendors, one schedule and a paper trail your consultant can audit.</p>
      </div>
      <div class="prose mt-3" data-reveal>
        <h2>Our mission</h2>
        <p>We deliver electrical and MEP projects safely, to the agreed standard and on schedule.</p>
        <h2>Our vision</h2>
        <p>We aim to be the region’s most trusted electrical contractor by combining technical expertise with sustainable infrastructure design.</p>
        <h2>Our values</h2>
        <p>Safety, quality, integrity and innovation guide our work from design to handover.</p>
      </div>
      <ul class="areas mt-3" data-reveal>
        <li>Class I licence</li><li>GSTIN ${GSTIN}</li><li>In-house engineers</li><li>Since 2014</li>
      </ul>
    </div>
    ${workItem("projects.html", "assets/img/engineers.jpg", "Navadurga Electricals engineers inspecting a switchgear panel", "Team", "Panel inspection", "Bengaluru")}
  </div>
</section>

<section class="section section--tight">
  <div class="wrap">
    <div class="grid cols-3">
      <figure class="frame" data-reveal="scale"><img src="assets/img/design.jpg" alt="Electrical single line diagram and floor plan marked up for a Bengaluru project" width="1248" height="832" loading="lazy"></figure>
      <figure class="frame" data-reveal="scale"><img src="assets/img/panels.jpg" alt="LT distribution panel room built and tested by Navadurga Electricals" width="1248" height="832" loading="lazy"></figure>
      <figure class="frame" data-reveal="scale"><img src="assets/img/plumbing.jpg" alt="Pump room with pressure gauges and risers installed by Navadurga Electricals" width="1248" height="832" loading="lazy"></figure>
    </div>
  </div>
</section>

<section class="section section--tight lime-bg">
  <div class="wrap">
    <div class="stats">
      <div class="st" data-reveal><span class="v"><span data-count="10">10</span><i>+</i></span><span class="l">Years on site</span></div>
      <div class="st" data-reveal><span class="v"><span data-count="200">200</span><i>+</i></span><span class="l">Projects delivered</span></div>
      <div class="st" data-reveal><span class="v"><span data-count="100">100</span><i>+</i></span><span class="l">Clients served</span></div>
      <div class="st" data-reveal><span class="v">0<i>·</i></span><span class="l">Reportable incidents</span></div>
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="head">
      <div>
        <p class="eyebrow" data-reveal>Leadership</p>
        <h2 class="h2" data-reveal>Small team.<br>Short chain.</h2>
      </div>
      <p data-reveal>You speak to the person who owns the decision, not a call centre.</p>
    </div>
    <div class="team">
      ${team
        .map(
          ([portrait, name, role, text]) => `<div class="member" data-reveal>
        ${portrait ? `<div class="member__portrait"><img src="assets/img/${portrait}.png" alt="Portrait of ${name}, ${role}" width="1024" height="1024" loading="lazy" decoding="async"></div>` : `<div class="ph" aria-hidden="true">${name.replace(/^Mr. /, "")[0]}</div>`}
        <span class="role">${role}</span>
        <h3>${name}</h3>
        ${text ? `<p>${text}</p>` : ""}
      </div>`
        )
        .join("\n      ")}
    </div>
  </div>
</section>

${ctaBlock("")}`;

  return shell({
    title: "About Navadurga Electricals | Class I Contractor",
    desc: "Navadurga Electricals is a Class I electrical and MEP contractor in Nagarabhavi, Bengaluru. In-house engineers, 10+ years and 200+ projects across Karnataka.",
    path: "/about",
    img: "engineers.jpg",
    active: "about",
    body,
    schema: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "AboutPage",
          name: "About Navadurga Electricals",
          url: SITE + "/about",
          isPartOf: { "@id": SITE + "/#website" },
          about: { "@id": SITE + "/#business" }
        },
        crumbs([["Home", "/"], ["About", "/about"]], "")
      ]
    }
  });
}

function contactPage() {
  const body = `
${phero(
    "",
    [["Home", "index.html"], ["Contact", "contact.html"]],
    "Tell us<br>the load.",
    "Contact our engineering team for site visits, formal quotations and project tenders.",
    "hero-contact.jpg",
    `<a class="btn" href="tel:${TEL1}"><span>Call ${PH1}</span>${ic("phone")}</a><a class="btn btn--ghost" href="${WAQ}" target="_blank" rel="noopener"><span>WhatsApp us</span></a>`
  )}

<section class="section">
  <div class="wrap cta__grid">
    <div>
      <p class="eyebrow" data-reveal>Direct lines</p>
      <h2 class="h2 mt-2" data-reveal>Reach<br>the office.</h2>
      <div class="contact-rows" data-reveal>
        <a href="tel:${TEL1}"><span class="i">${ic("phone", 1.8)}</span><span><small>Call the office</small>${PH1}</span></a>
        <a href="${WAQ}" target="_blank" rel="noopener"><span class="i">${ic("wa", 1.8)}</span><span><small>WhatsApp</small>${PH2}</span></a>
        <a href="mailto:${EMAIL}"><span class="i">${ic("mail", 1.8)}</span><span><small>Email</small>${EMAIL}</span></a>
        <a href="https://maps.google.com/?q=Navadurga+Electricals+Nagarabhavi+Bengaluru" target="_blank" rel="noopener"><span class="i">${ic("pin", 1.8)}</span><span><small>Office</small>${ADDR}</span></a>
      </div>
      <table class="spec mt-3" data-reveal>
        <tbody>
          <tr><th scope="row">Office hours</th><td>Monday to Saturday, 9 am to 6 pm. Sunday closed except for emergencies.</td></tr>
          <tr><th scope="row">Enquiries</th><td>Our team responds within 24 hours. For tenders and formal quotations, email your project details.</td></tr>
          <tr><th scope="row">GSTIN</th><td>${GSTIN}</td></tr>
        </tbody>
      </table>
    </div>
    ${quoteForm("Request a quotation", "Fill this and it opens in WhatsApp, ready to send.", true)}
  </div>
</section>

<section class="section">
  <div class="wrap split">
    <div>
      <h2 class="h2">Office location</h2>
      <p class="lead mt-2">${ADDR}</p>
      <iframe class="mt-2" title="Navadurga Electricals registered office in Nagarabhavi" src="https://www.google.com/maps?q=433%2C+2nd+D+Main+Road%2C+11th+Block%2C+2nd+Stage%2C+Nagarabhavi%2C+Bengaluru+560072&amp;output=embed" width="100%" height="310" style="border:0" loading="lazy" allowfullscreen></iframe>
    </div>
    <div><h2 class="h2">FAQs</h2>${faqList(contactQuestions)}</div>
  </div>
</section>

<section class="section section--tight panel">
  <div class="wrap split">
    <div>
      <p class="eyebrow" data-reveal>Coverage</p>
      <h2 class="h2 mt-2" data-reveal>Where we<br>reach.</h2>
    </div>
    <div data-reveal>
      <p class="lead-areas">Primary service areas</p>
      <ul class="areas areas--primary"><li>Bengaluru (Bangalore)</li><li>Mangaluru (Mangalore)</li><li>Karkala</li></ul>
      <p class="lead-areas">Other areas served</p>
      <ul class="areas">
        <li>Nagarabhavi</li><li>Rajajinagar</li><li>Yeshwanthpur</li><li>Peenya</li><li>Hebbal</li><li>Whitefield</li><li>Electronic City</li><li>Bommasandra</li><li>Devanahalli</li><li>Mysuru</li><li>Tumakuru</li><li>Hassan</li><li>Ramanagara</li><li>Mandya</li>
      </ul>
    </div>
  </div>
</section>`;

  return shell({
    title: "Contact Navadurga Electricals | Bangalore Office",
    desc: "Call +91 73385 91198 or WhatsApp our Bengaluru office for electrical and MEP project enquiries in Bangalore, Mangalore and Karkala.",
    path: "/contact",
    img: "substation.jpg",
    active: "contact",
    body,
    schema: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "ContactPage",
          name: "Contact Navadurga Electricals",
          url: SITE + "/contact",
          isPartOf: { "@id": SITE + "/#website" }
        },
        business,
        crumbs([["Home", "/"], ["Contact", "/contact"]], "")
      ]
    }
  });
}

function legalPage({ file, title, desc, h1, intro, sections }) {
  const body = `
${phero("", [["Home", "index.html"], [h1, file]], h1, intro, "hero-legal.jpg", '<a class="btn" href="contact.html#quote">Get a quote</a>')}

<section class="section">
  <div class="wrap" style="max-width:900px">
    <div class="prose" data-reveal>
      ${sections
        .map(([h, ps]) => `<h2>${h}</h2>${ps.map((p) => `<p>${p}</p>`).join("")}`)
        .join("\n      ")}
      <p class="mono muted mt-4">Last updated: 14 December 2026</p>
    </div>
  </div>
</section>`;
  return shell({
    title,
    desc,
    path: "/" + file.replace(".html", ""),
    img: "conduit.jpg",
    active: "",
    body,
    schema: {
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "WebPage", name: h1, url: SITE + "/" + file.replace(".html", ""), isPartOf: { "@id": SITE + "/#website" } },
        crumbs([["Home", "/"], [h1, "/" + file.replace(".html", "")]], "")
      ]
    }
  });
}

/* ---------- write ---------- */
const companyNavKey = {
  clients: "clients",
  gallery: "gallery",
  testimonials: "testimonials",
  careers: "careers",
  enquiry: "enquiry"
};

function companyPage(slug, heading, intro, image, content, action, hero) {
  const trail = [["Home", "index.html"], [heading, slug + ".html"]];
  return shell({
    title: heading + " | Navadurga Electricals",
    desc: intro, path: "/" + slug, img: image, active: companyNavKey[slug] || "",
    body: phero("", trail, heading, intro, hero || image, action) + content,
    schema: { "@context": "https://schema.org", "@graph": [
      { "@type": "WebPage", name: heading, url: SITE + "/" + slug, isPartOf: { "@id": SITE + "/#website" } },
      crumbs([["Home", "/"], [heading, "/" + slug]], "")
    ] }
  });
}

/* ---------- careers content: edit content/careers.json ---------- */
const careersFile = new URL("../content/careers.json", import.meta.url);
let careers;
try {
  careers = JSON.parse(readFileSync(careersFile, "utf8"));
} catch (err) {
  throw new Error("content/careers.json is not valid JSON: " + err.message);
}
for (const key of ["email", "hero", "openings", "steps", "whyJoin", "cta"]) {
  if (!careers[key]) throw new Error('content/careers.json is missing "' + key + '"');
}
if (typeof careers.email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(careers.email)) {
  throw new Error("content/careers.json: email is not valid");
}
if (!Array.isArray(careers.openings.roles)) throw new Error("content/careers.json: openings.roles must be a list");
if (!careers.openings.roles.length) throw new Error("content/careers.json: add at least one role");
if (!Array.isArray(careers.steps.items)) throw new Error("content/careers.json: steps.items must be a list");
if (!Array.isArray(careers.whyJoin.cards)) throw new Error("content/careers.json: whyJoin.cards must be a list");

const careerEsc = s =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const careerLines = s => careerEsc(s).replace(/\n/g, "<br>");

const careersEmail = careers.email;
const roleList = careers.openings.roles;
const roleWords = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const roleCount = roleList.length;
const roleHeading =
  (roleWords[roleCount] || roleCount) +
  " role" +
  (roleCount === 1 ? "" : "s") +
  "." +
  (careers.openings.teamLine ? "<br>" + careerEsc(careers.openings.teamLine) : "");

const careerRoles = `<div class="jobs">
    ${roleList
      .map(
        (role) => `<a class="job" href="mailto:${careerEsc(careersEmail)}?subject=${encodeURIComponent("Application: " + role.title)}" data-reveal>
      <div><h3>${careerEsc(role.title)}</h3><p>${careerEsc(role.meta)}</p></div>
      <span class="go">${ic("arrow", 1.8)}</span>
    </a>`
      )
      .join("\n    ")}
  </div>`;

const careerCards = careers.whyJoin.cards;
const careerSteps = careers.steps.items;

const recruitment = `
<section class="section" id="openings">
  <div class="wrap">
    <div class="head" data-reveal>
      <div>
        <p class="eyebrow">${careerEsc(careers.openings.eyebrow)}</p>
        <h2 class="h2">${roleHeading}</h2>
      </div>
      <p>${careerEsc(careers.openings.intro)}</p>
    </div>
    ${careerRoles}
    <p class="mono muted mt-3">No match? Send your CV to <a href="mailto:${careerEsc(careersEmail)}">${careerEsc(careersEmail)}</a>. ${careerEsc(careers.openings.note)}</p>
  </div>
</section>

<section class="section panel">
  <div class="wrap">
    <div class="head" data-reveal>
      <div>
        <p class="eyebrow">${careerEsc(careers.steps.eyebrow)}</p>
        <h2 class="h2">${careerLines(careers.steps.heading)}</h2>
      </div>
    </div>
    <div class="steps steps--3">
      ${careerSteps
        .map(
          (step, i) => `<div class="step" data-reveal><span class="n">${String(i + 1).padStart(2, "0")}</span><h3>${careerEsc(step.title)}</h3><p>${careerEsc(step.text)}</p></div>`
        )
        .join("\n      ")}
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="head" data-reveal>
      <div>
        <p class="eyebrow">${careerEsc(careers.whyJoin.eyebrow)}</p>
        <h2 class="h2">${careerLines(careers.whyJoin.heading)}</h2>
      </div>
    </div>
    <div class="cards">
      ${careerCards
        .map(
          (card, i) => `<div class="card" data-reveal><span class="k">${String(i + 1).padStart(2, "0")}</span><h3>${careerEsc(card.title)}</h3><p>${careerEsc(card.text)}</p></div>`
        )
        .join("\n      ")}
    </div>
  </div>
</section>

<section class="section lime-bg">
  <div class="wrap">
    <span class="eyebrow" data-reveal>${careerEsc(careers.cta.eyebrow)}</span>
    <h2 class="h2 mt-2" data-reveal>${careerLines(careers.cta.heading)}</h2>
    <div class="actions mt-3" data-reveal>
      <a class="btn btn--dark" href="mailto:${careerEsc(careersEmail)}"><span>Email ${careerEsc(careersEmail)}</span>${ic("arrow")}</a>
      <a class="btn btn--ghost" style="border-color:rgba(7,8,10,.3);color:var(--ink)" href="tel:${TEL1}"><span>Call ${PH1}</span></a>
    </div>
  </div>
</section>`;

const clientQuotes = [
  ["Project Manager, L&amp;T Construction", "Navadurga Electricals executed our entire HT/LT installation flawlessly. Their adherence to safety and timelines is commendable."],
  ["Facility Head, Sobha Developers", "We rely on them for 24/7 MEP maintenance. They are quick to respond and always have the right technical solutions."],
  ["Director, Brigade Group", "The plumbing and electrical designs provided were highly detailed and helped us get CEIG approvals without any hassle."]
];

const quoteCards = (list) =>
  list
    .map(
      ([who, text]) => `<figure class="quote-card" data-reveal>
        <span class="stars" aria-hidden="true">★★★★★</span>
        <blockquote><p>“${text}”</p></blockquote>
        <figcaption class="who">${who}</figcaption>
      </figure>`
    )
    .join("\n      ");

const clientContent = `
<section class="section">
  <div class="wrap">
    <div class="head" data-reveal>
      <div>
        <p class="eyebrow">Since 2014</p>
        <h2 class="h2">${clients.length} names.<br>One standard.</h2>
      </div>
      <p>Industry, campuses, public utilities and developers across South India.</p>
    </div>
    <ul class="logos logos--tiles">
      ${clientLogos}
    </ul>
    <p class="mono muted mt-3">Company logos remain the property of their owners.</p>
  </div>
</section>

<section class="section panel">
  <div class="wrap">
    <div class="head" data-reveal>
      <div>
        <p class="eyebrow">Client feedback</p>
        <h2 class="h2">What they say.</h2>
    </div>
    </div>
    <div class="quotes quotes--3">
      ${quoteCards(clientQuotes)}
    </div>
    <div class="mt-3" data-reveal><a class="arrow-link" href="testimonials.html">Read all testimonials ${ic("arrow", 1.6)}</a></div>
  </div>
</section>

${ctaBlock("")}`;

const testimonialCards = [
  ["Rakesh Kumar", "Project Manager", "Excellent service and on-time delivery. Highly professional team!"],
  ["Priya R", "Site Engineer", "Reliable and quality electrical execution. Recommend them for any project."],
  ["Anand K", "Client", "Good support and maintenance service. Very satisfied with their work."],
  ["Facility Head", "Sobha Developers", "We rely on them for 24/7 MEP maintenance. They are quick to respond and always have the right technical solutions."]
];

const testimonialContent = `
<section class="section">
  <div class="wrap">
    <div class="quote-big">
      <div data-reveal>
        <span class="eyebrow">Client words</span>
        <div class="mt-2"><blockquote>“They executed our entire HT/LT installation <em>flawlessly</em>. Safety and timelines were spot on.”</blockquote></div>
        <figcaption>Project Manager · L&amp;T Construction</figcaption>
      </div>
      <div class="quote-side" data-reveal>
        <div><span class="stars" aria-hidden="true">★★★★★</span><p>“The plumbing and electrical designs were highly detailed and helped us get CEIG approvals without any hassle.”</p><b>Director · Brigade Group</b></div>
        <div><span class="stars" aria-hidden="true">★★★★★</span><p>“A crew that reads drawings and finishes the punch list. We have used them on three sites.”</p><b>Facility Head · Embassy Group</b></div>
        <a class="btn btn--ghost" href="clients.html">View our clients</a>
      </div>
    </div>
  </div>
</section>

<section class="section panel">
  <div class="wrap">
    <div class="head" data-reveal>
      <div>
        <p class="eyebrow">More reviews</p>
        <h2 class="h2">Straight from site.</h2>
      </div>
      <p>Quotes from project managers, site engineers and facility teams.</p>
    </div>
    <div class="quotes">
      ${quoteCards(testimonialCards.map(([n, r, t]) => [n + " \u00b7 " + r, t]))}
    </div>
  </div>
</section>

${ctaBlock("")}`;

const gallery = `
<section class="section">
  <div class="wrap">
    <div class="head" data-reveal>
      <div>
        <p class="eyebrow">200+ jobs</p>
        <h2 class="h2">Inside the work.</h2>
      </div>
      <p>Select a photo to open it full size. Use the arrow keys to move.</p>
    </div>
    <div class="shots">
      ${projectPhotos
        .map(
          ([img, name, location, tag]) => `<a class="shot" href="assets/img/${img}" data-lightbox data-cap="${name} · ${location}" aria-label="Open photo: ${name}" data-reveal>
        <img src="assets/img/${img}" alt="${name} by Navadurga Electricals, ${location}" width="1248" height="832" loading="lazy">
        <span class="cap">${name}<span>${tag}</span></span>
      </a>`
        )
        .join("\n      ")}
    </div>
  </div>
</section>

${ctaBlock("")}`;

const enquiryContent = `
<section class="section" id="quote">
  <div class="wrap split">
    <div data-reveal>
      <span class="eyebrow">Project enquiry</span>
      <h2 class="h2 mt-2">Tell us<br>the job.</h2>
      <p class="lead mt-3">Give us the site, the load and your start date. You get a written quote, not a sales call.</p>
      <div class="contact-rows mt-3">
        <a href="tel:${TEL1}"><span class="i">${ic("phone", 1.8)}</span><span><small>Call the office</small>${PH1}</span></a>
        <a href="${WAQ}" target="_blank" rel="noopener"><span class="i">${ic("wa", 1.8)}</span><span><small>WhatsApp</small>${PH2}</span></a>
        <a href="mailto:${EMAIL}"><span class="i">${ic("mail", 1.8)}</span><span><small>Tenders and drawings</small>${EMAIL}</span></a>
      </div>
      <table class="spec mt-3">
        <caption class="mono muted" style="text-align:left;padding-bottom:.6rem">Office hours</caption>
        <tbody>
          <tr><th scope="row">Monday to Saturday</th><td>9 am to 6 pm</td></tr>
          <tr><th scope="row">Sunday</th><td>Closed, except emergencies</td></tr>
          <tr><th scope="row">Emergency support</th><td>24/7 for AMC clients</td></tr>
          <tr><th scope="row">Reply time</th><td>Within 24 hours</td></tr>
        </tbody>
      </table>
    </div>
    ${quoteForm("Request a quotation", "Send it straight to our WhatsApp desk.")}
  </div>
</section>

<section class="section panel">
  <div class="wrap">
    <div class="head" data-reveal>
      <div>
        <p class="eyebrow">After you send</p>
        <h2 class="h2">What happens next.</h2>
      </div>
    </div>
    <div class="steps">
      <div class="step" data-reveal><span class="n">01</span><h3>We read it</h3><p>A engineer reads your details. No call centre in between.</p></div>
      <div class="step" data-reveal><span class="n">02</span><h3>We call back</h3><p>You get a call within 24 hours to confirm scope and site access.</p></div>
      <div class="step" data-reveal><span class="n">03</span><h3>Site visit</h3><p>We measure the load and check the existing supply. The first visit is free.</p></div>
      <div class="step" data-reveal><span class="n">04</span><h3>Written quote</h3><p>A bill of quantities with makes, quantities and a timeline. Valid for 30 days.</p></div>
    </div>
  </div>
</section>`;

const pages = {
  "enquiry.html": companyPage("enquiry", "Project enquiry", "Tell us which service you need, where the site is and when you plan to start. For drawings or tender documents, email our office.", "design.jpg", enquiryContent, `<a class="btn" href="#quote"><span>Start an enquiry</span>${ic("arrow")}</a>`, "hero-enquiry.jpg"),
  "careers.html": companyPage("careers", careers.hero.heading, careers.hero.intro, "engineers.jpg", recruitment, `<a class="btn" href="#openings"><span>See open roles</span>${ic("arrow")}</a><a class="btn btn--ghost" href="mailto:${careerEsc(careersEmail)}"><span>Email your CV</span></a>`, "hero-careers.jpg"),
  "clients.html": companyPage("clients", "Our clients", "Meet the organisations we serve across industry, commercial development and public infrastructure in South India.", "facility.jpg", clientContent, '<a class="btn" href="testimonials.html"><span>Read testimonials</span></a>', "hero-clients.jpg"),
  "testimonials.html": companyPage("testimonials", "Testimonials", "Read what project managers, site engineers and clients say about our electrical installations and maintenance.", "panels.jpg", testimonialContent, '<a class="btn" href="clients.html"><span>View our clients</span></a>', "hero-testimonials.jpg"),
  "gallery.html": companyPage("gallery", "Site gallery", "Explore electrical, plumbing, solar and facility work across Karnataka. Select a photograph to view it in full.", "substation.jpg", gallery, '<a class="btn" href="projects.html"><span>View projects</span></a>', "hero-gallery.jpg"),
  "index.html": homePage(),
  "services.html": servicesPage(),
  "projects.html": projectsPage(),
  "about.html": aboutPage(),
  "contact.html": contactPage(),
  "privacy-policy.html": legalPage({
    file: "privacy-policy.html",
    title: "Privacy Policy | Navadurga Electricals",
    desc: "How Navadurga Electricals collects, uses and protects the personal details you send through this website, phone calls and WhatsApp enquiries.",
    h1: "Privacy policy",
    intro: "What we collect, why we collect it and how you can ask us to remove it.",
    sections: [
      ["What we collect", ["We collect the name, phone number, email and site details that you type into the quote form, send on WhatsApp, or give on a call.", "Our server logs the pages you visit and the browser you use. This data stays anonymous."]],
      ["Why we use it", ["To answer your enquiry, prepare a quotation, plan a site visit and keep a record of the work. We do not sell your details.", "We may send a follow-up call or message about the enquiry you raised."]],
      ["Who sees it", ["Only our office staff and the engineers assigned to your site. We share details with a statutory authority only when the law asks for them."]],
      ["How long we keep it", ["Enquiry data stays for two years. Project records stay for the warranty period and for as long as tax law requires."]],
      ["Your choices", [`Write to ${EMAIL} to see, correct or delete your details. We act within 30 days.`]],
      ["Cookies", ["The site does not set advertising cookies. Your browser may cache fonts and images to load pages faster."]]
    ]
  }),
  "terms-conditions.html": legalPage({
    file: "terms-conditions.html",
    title: "Terms and Conditions | Navadurga Electricals",
    desc: "The terms that apply when you use the Navadurga Electricals website, request a quotation or engage us for electrical and MEP work in Karnataka.",
    h1: "Terms and conditions",
    intro: "The short version of how we work with you.",
    sections: [
      ["Website use", ["The content here is for information. Site photos show past work and may not match your project.", "Do not copy our text or images without written permission."]],
      ["Quotations", ["A quotation is valid for 30 days from its date. Rates can change if the scope, make or quantity changes.", "A written purchase order or signed acceptance starts the contract."]],
      ["Payments", ["Advance, progress and final payments follow the schedule in the quotation. Goods remain our property until the final payment clears.", "Taxes are charged as per the GST rate on the invoice date."]],
      ["Site and safety", ["You give safe access, power and storage at the site. We follow the safety plan and the licences that the work needs.", "Delays caused by approvals, other vendors or site conditions move the schedule by the same number of days."]],
      ["Warranty", ["Workmanship is warranted for 12 months from handover unless the quotation says otherwise. Material carries the manufacturer warranty.", "The warranty does not cover misuse, unauthorised changes or damage from a third party."]],
      ["Law", ["These terms follow the laws of India. Courts at Bengaluru have jurisdiction."]]
    ]
  })
};

for (const s of services) {
  pages["services/" + s.slug + ".html"] = servicePage(s);
}

for (const [file, html] of Object.entries(pages)) {
  writeFileSync(new URL("../" + file, import.meta.url), html);
}
console.log("Wrote " + Object.keys(pages).length + " pages.");
const locations = Object.values(pages).map(html => html.match(/rel="canonical" href="([^"]+)"/)[1]);
writeFileSync(new URL("../sitemap.xml", import.meta.url), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${locations.sort().map(url => "  <url><loc>" + url + "</loc></url>").join("\n")}
</urlset>
`);

// Add local electrical search landing page after generating the sitemap.
await import('./local-seo.mjs');
await import('./clean-links.mjs');
await import('./knowledge.mjs');
