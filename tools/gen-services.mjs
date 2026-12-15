/**
 * Generates the seven service landing pages in /services from one template.
 * Static output: no server or build step is needed to serve the site.
 * Run: node tools/gen-services.mjs
 */
import { writeFileSync, mkdirSync } from "node:fs";

const R = "../";
const SITE = "https://www.navadurgaelectricals.com";
const PHONE = "+917338591198";
const PHONE_TXT = "+91 73385 91198";
const WA = "917349034720";

const services = [
  {
    slug: "ht-lt",
    name: "HT/LT Electrical Contracting",
    short: "HT/LT Electrical",
    title: "HT/LT Electrical Contractor in Bangalore | Navadurga Electricals",
    meta: "Class I HT/LT electrical contractor in Bangalore: transformer installation, substation erection, HT switchgear, cabling and panel work. Call +91 73385 91198 for a quote.",
    h1: "HT and LT electrical work, from transformer to final circuit.",
    intro: "Substations, switchgear, cabling and distribution boards for industrial units, commercial towers and institutional campuses across Karnataka.",
    image: "substation.jpg",
    alt: "High voltage substation with transformer bank installed by Navadurga Electricals",
    bullets: [
      "Transformer supply, erection and commissioning from 100 kVA to 2500 kVA",
      "HT switchgear, ring main units, VCB and ACB panel installation",
      "HT and LT cable laying, jointing, termination and route markers",
      "Earthing pits, lightning protection and earth resistance testing",
      "Panel schedules, single-line diagrams and load balancing",
      "KPTCL and BESCOM liaison, inspection support and energisation"
    ],
    scope: [
      ["Site survey and load study", "We record the sanctioned load, existing supply, cable routes and space constraints before quoting."],
      ["Design and drawings", "Single-line diagram, cable sizing, fault level check, panel schedule and earthing layout, stamped by our engineer."],
      ["Supply and erection", "Transformer, HT panel, RMU, LT panel, bus ducts, cabling and structure. We share make and rating for every item."],
      ["Testing and energisation", "Insulation resistance, earth resistance, relay settings, oil filtration records and load trials."]
    ],
    specs: [
      ["Licence", "Govt. authorised Class I electrical contractor"],
      ["Voltage class", "LT 415 V · HT 11 kV and 33 kV"],
      ["Transformer range", "100 kVA to 2500 kVA"],
      ["Typical duration", "2 to 8 weeks after approval"],
      ["Standards", "IS 732, IS 3043, IS 2026, CEA regulations"],
      ["Handover file", "Test reports, as-built drawings, warranty documents"]
    ],
    faqs: [
      ["Do you handle KPTCL approval for a new HT connection?", "Yes. We prepare the application, drawings and load details, coordinate the inspection and follow the file until energisation."],
      ["Can you work inside a running plant?", "Yes. Shutdowns are planned in slots agreed with your plant team, with temporary supply and lockout-tagout procedures."],
      ["What does an HT substation cost?", "Cost depends on transformer rating, distance to the KPTCL feeder and switchgear make. Send your load and we return an itemised BOQ in 48 hours."]
    ]
  },
  {
    slug: "plumbing",
    name: "Commercial & Industrial Plumbing",
    short: "Plumbing",
    title: "Commercial & Industrial Plumbing Contractor Bangalore | Navadurga",
    meta: "Heavy-duty plumbing contractor in Bangalore for commercial and industrial sites: water supply, drainage, pumping stations and sanitary installation. Free site visit.",
    h1: "Plumbing systems built for buildings that never stop.",
    intro: "Water supply, drainage, pumping and sanitary installation for factories, hotels, hospitals, apartments and office campuses.",
    image: "conduit.jpg",
    alt: "Industrial piping and cable tray installation by Navadurga Electricals",
    bullets: [
      "CPVC, UPVC, GI, SS and HDPE piping for supply and drainage",
      "Pump rooms, hydro-pneumatic systems and pressure-boosting sets",
      "Sump, overhead tank and underground tank plumbing",
      "Sanitary fixtures, floor drains and rainwater downpipes",
      "Pressure testing, chlorination and leak rectification",
      "Riser shaft coordination with electrical and HVAC services"
    ],
    scope: [
      ["Load and flow calculation", "Fixture units, demand flow, tank sizing and pump head worked out before material is ordered."],
      ["Shop drawings", "Isometric riser diagrams, shaft layouts and support details coordinated with the civil grid."],
      ["Installation", "Piping, valves, supports, insulation, pumps and fixtures installed by our own fitters and welders."],
      ["Testing", "Hydro pressure test, flow test and disinfection records handed over with the as-built set."]
    ],
    specs: [
      ["Piping systems", "CPVC · UPVC · GI · SS 304 · HDPE"],
      ["Pressure test", "1.5× working pressure, held for 60 minutes"],
      ["Typical duration", "3 to 10 weeks by building size"],
      ["Sectors", "Industrial, commercial, hospitality, healthcare"],
      ["Warranty", "12 months on workmanship"],
      ["Maintenance", "Optional AMC with quarterly checks"]
    ],
    faqs: [
      ["Do you take up plumbing repair work in occupied buildings?", "Yes. We plan shut-offs by block and work outside business hours where needed, so tenants are not disturbed."],
      ["Can you replace old GI lines with CPVC or PPR?", "Yes. We phase the replacement to keep supply running, and test each section before it goes back into service."],
      ["Do you supply material or only labour?", "Both. We quote supply-and-install with brands named, or labour-only if your purchase team handles material."]
    ]
  },
  {
    slug: "mep-maintenance",
    name: "MEP Maintenance & AMC",
    short: "MEP Maintenance",
    title: "MEP Maintenance & AMC Bangalore | Navadurga Electricals",
    meta: "24/7 MEP maintenance and AMC in Bangalore: preventive checks, thermography, electrical and HVAC repair, plumbing callouts. Annual contracts for commercial buildings.",
    h1: "Maintenance that finds the fault before the power does.",
    intro: "Annual maintenance contracts and on-call repair for electrical, plumbing and HVAC systems in occupied commercial and industrial buildings.",
    image: "engineers.jpg",
    alt: "Navadurga maintenance engineers checking a building electrical panel",
    bullets: [
      "Monthly preventive checks with a signed checklist",
      "Thermographic scanning of panels and joints",
      "Earth resistance and insulation resistance testing",
      "Pump, motor and HVAC servicing",
      "24/7 breakdown response with a 4-hour city target",
      "Spare-parts list and annual replacement budget"
    ],
    scope: [
      ["Asset audit", "We tag every panel, pump and motor, then build a register with rating, age and condition."],
      ["Schedule", "A twelve-month calendar of monthly, quarterly and annual tasks, agreed with your facility head."],
      ["Response", "One number for breakdowns. An engineer attends, and a written report follows within 24 hours."],
      ["Review", "Quarterly review of downtime, energy use and repeat faults, with corrective recommendations."]
    ],
    specs: [
      ["Response time", "4 hours inside Bengaluru, 24 hours statewide"],
      ["Coverage", "Electrical · Plumbing · HVAC · Fire systems"],
      ["Reporting", "Monthly compliance report with photographs"],
      ["Contract length", "12 months, renewable"],
      ["Staffing", "Resident engineers available on request"],
      ["Escalation", "Named manager with direct mobile number"]
    ],
    faqs: [
      ["What is included in an AMC?", "Scheduled preventive maintenance, labour for breakdowns, testing, reports and priority response. Spares are billed at agreed rates."],
      ["Do you maintain buildings we did not build?", "Yes. Most of our AMC clients came to us after handover from another contractor."],
      ["Can you attend breakdowns at night?", "Yes. The emergency line is staffed 24/7 and night callouts are part of the contract."]
    ]
  },
  {
    slug: "mep-designing",
    name: "MEP Designing",
    short: "MEP Designing",
    title: "MEP Design & CAD Drawings Bangalore | Navadurga Electricals",
    meta: "MEP design services in Bangalore: electrical load calculation, single-line diagrams, lighting layout, plumbing and HVAC CAD drawings, coordinated clash-free services.",
    h1: "Drawings that survive the site.",
    intro: "Electrical, plumbing and mechanical design with coordinated CAD drawings and load calculations that contractors can build from.",
    image: "conduit.jpg",
    alt: "Coordinated MEP service routing with cable trays and piping",
    bullets: [
      "Electrical load calculation and demand factor study",
      "Single-line diagrams and panel schedules",
      "Lighting layout with lux level checks",
      "Plumbing, drainage and water supply layouts",
      "HVAC duct and refrigerant routing",
      "Clash-checked combined services drawing"
    ],
    scope: [
      ["Brief and survey", "We read the architectural set, confirm occupancy, equipment loads and statutory requirements."],
      ["Calculations", "Connected load, diversity, cable and breaker sizing, voltage drop, pump head and duct sizing with workings shown."],
      ["Drawings", "AutoCAD sheets for power, lighting, fire alarm, plumbing and HVAC, plus a combined coordination drawing."],
      ["Support", "We answer contractor queries during execution and issue revisions for site changes."]
    ],
    specs: [
      ["Deliverable", "AutoCAD DWG and PDF sheet set"],
      ["Studies", "Load, voltage drop, short circuit, lux, flow"],
      ["Coordination", "Clash-checked combined services drawing"],
      ["Turnaround", "7 to 14 days for a mid-size building"],
      ["Revisions", "Two rounds included"],
      ["Codes", "NBC 2016, IS 732, IS 3646, IS 3043"]
    ],
    faqs: [
      ["Can you design from an architect's PDF?", "Yes. We work from PDF or DWG plans, and flag any dimension or shaft issue before starting."],
      ["Do you stamp drawings for approval?", "Our licensed engineer signs the electrical drawings for submission; structural and architectural stamping stays with the respective consultant."],
      ["Do you design for existing buildings?", "Yes. We survey the existing services, then produce as-built and upgrade drawings."]
    ]
  },
  {
    slug: "facility-management",
    name: "MEP Facility Management",
    short: "Facility Management",
    title: "MEP Facility Management Bangalore | Navadurga Electricals",
    meta: "MEP facility management in Bangalore: resident engineers, building management systems, power quality, utility operations and infrastructure upkeep for occupied buildings.",
    h1: "Your plant room, run by people who built it.",
    intro: "Complete building utility management with resident engineers, system monitoring and planned upkeep for offices, malls, hospitals and industrial campuses.",
    image: "engineers.jpg",
    alt: "Facility engineers managing building MEP systems",
    bullets: [
      "Resident electrical and plumbing engineers",
      "Building management system operation",
      "Power quality analysis and harmonic correction",
      "Energy monitoring and consumption reporting",
      "Vendor coordination for lifts, DG and fire systems",
      "Statutory compliance calendar and records"
    ],
    scope: [
      ["Mobilisation", "Asset register, staff deployment, shift roster and emergency contact tree in the first two weeks."],
      ["Operations", "Daily rounds, log sheets, permit-to-work control and incident reporting."],
      ["Engineering", "Load management, power factor correction, transformer oil checks and DG testing."],
      ["Reporting", "Monthly management report with uptime, energy, complaints and closed actions."]
    ],
    specs: [
      ["Staffing", "Resident engineers, technicians and helpers"],
      ["Shift cover", "Single, double or 24/7 as required"],
      ["Systems", "Electrical · Plumbing · HVAC · DG · BMS"],
      ["Reporting", "Monthly KPI and energy report"],
      ["Compliance", "Inspection and testing calendar"],
      ["Contract", "Annual, with clear SLA"]
    ],
    faqs: [
      ["Can you take over a newly handed-over building?", "Yes. We start with a snag review and asset register, then move into operations."],
      ["Do you provide the technical staff directly?", "Yes. Our engineers and technicians are on our payroll, with backup from the project team."],
      ["How do you measure performance?", "Uptime, response time, complaint closure and energy use per square foot, reviewed every month."]
    ]
  },
  {
    slug: "solar-inverter-installations",
    name: "Solar & Inverter Installation",
    short: "Solar & Inverter",
    title: "Rooftop Solar & Inverter Installation Bangalore | Navadurga",
    meta: "Turnkey rooftop solar installation in Bangalore with net metering approval, on-grid and off-grid systems, inverters and battery backup. Get a free solar estimate.",
    h1: "Sunlight into sanctioned load.",
    intro: "Turnkey rooftop solar plants and heavy-duty inverter backup systems, with approvals, structure, wiring and commissioning handled end to end.",
    image: "solar.jpg",
    alt: "Rooftop solar panel array installed on a commercial building",
    bullets: [
      "On-grid, off-grid and hybrid rooftop solar plants",
      "Structure design for wind load and roof type",
      "Inverter, ACDB, DCDB and DC cabling",
      "Battery backup and UPS integration",
      "BESCOM net metering application and approval",
      "Performance monitoring and cleaning schedule"
    ],
    scope: [
      ["Shadow and load study", "Roof measurement, shading analysis and consumption pattern to size the plant correctly."],
      ["Design", "Module layout, string sizing, structure and cable route with a generation estimate."],
      ["Installation", "Mounting structure, modules, inverter, protection and earthing installed to code."],
      ["Approval and handover", "Net metering file, inspection, commissioning and monitoring app setup."]
    ],
    specs: [
      ["System types", "On-grid · Off-grid · Hybrid"],
      ["Typical payback", "4 to 6 years on commercial tariffs"],
      ["Warranty", "25 years performance on modules"],
      ["Approvals", "BESCOM net metering handled by us"],
      ["Monitoring", "App-based generation tracking"],
      ["Maintenance", "Annual cleaning and inspection plan"]
    ],
    faqs: [
      ["How much roof area do I need?", "About 100 square feet per kW for a standard tilted array. We confirm after a roof survey."],
      ["Will net metering reduce my bill?", "Yes. Units exported to the grid are adjusted against your consumption as per BESCOM rules."],
      ["Can I add battery backup later?", "Yes, if the inverter is hybrid-ready. We recommend planning for it at design stage."]
    ]
  },
  {
    slug: "pwd-civil-contractor",
    name: "PWD Civil Contracting & Maintenance",
    short: "PWD Civil Works",
    title: "PWD Civil Contractor & Building Maintenance Bangalore | Navadurga",
    meta: "PWD civil contractor in Bangalore for building repair, waterproofing, structural upkeep and infrastructure maintenance. Government and private site experience.",
    h1: "Civil upkeep that protects the asset.",
    intro: "Building repair, waterproofing and infrastructure maintenance for government departments, institutions and private campuses.",
    image: "substation.jpg",
    alt: "Civil and infrastructure maintenance work at an industrial campus",
    bullets: [
      "Plaster, tiling, painting and structural repair",
      "Terrace, toilet and basement waterproofing",
      "RCC repair and crack treatment",
      "Compound walls, drains and paving",
      "Pump room and sump civil works",
      "Annual upkeep contracts for campuses"
    ],
    scope: [
      ["Condition survey", "We inspect and photograph the defect, then explain the cause before quoting a repair."],
      ["Method statement", "Material, sequence and curing plan written down for approval."],
      ["Execution", "Skilled masons and waterproofing applicators with supervision and safety cover."],
      ["Post-check", "Water ponding test or inspection after curing, with a warranty note."]
    ],
    specs: [
      ["Works", "Repair · Waterproofing · Finishing · External"],
      ["Warranty", "Up to 5 years on waterproofing systems"],
      ["Sectors", "Government, institutional, industrial"],
      ["Site cover", "Bengaluru and districts of Karnataka"],
      ["Safety", "Helmet, harness and barricading on all sites"],
      ["Billing", "Measurement-based, itemised"]
    ],
    faqs: [
      ["Do you take government department work?", "Yes. We work with PWD and other departments, and supply measurement books and completion certificates."],
      ["Which waterproofing system do you use?", "We choose between APP membrane, polyurethane, crystalline or cementitious systems based on the surface and exposure."],
      ["Can repair work happen without vacating the building?", "Yes, in most cases. We phase the work area by area and keep access routes clean."]
    ]
  }
];

const others = (current) => services.filter((s) => s.slug !== current).map((s) =>
  `<li><a href="${s.slug}.html">${s.short}<span aria-hidden="true">→</span></a></li>`).join("");

const page = (s) => {
  const url = `${SITE}/services/${s.slug}`;
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: s.faqs.map(([q, a]) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a }
    }))
  };
  const serviceSchema = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: s.name,
    serviceType: s.name,
    description: s.meta,
    url,
    provider: {
      "@type": "ElectricalContractor",
      name: "Navadurga Electricals",
      telephone: PHONE,
      url: `${SITE}/`,
      address: {
        "@type": "PostalAddress",
        streetAddress: "No. 433, 11th Block, 2nd 'D' Main, Second Stage, Nagarabhavi",
        addressLocality: "Bengaluru",
        addressRegion: "Karnataka",
        postalCode: "560072",
        addressCountry: "IN"
      }
    },
    areaServed: { "@type": "State", name: "Karnataka" },
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: s.name,
      itemListElement: s.bullets.map((b) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: b } }))
    }
  };
  const crumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
      { "@type": "ListItem", position: 2, name: "Services", item: `${SITE}/services` },
      { "@type": "ListItem", position: 3, name: s.name, item: url }
    ]
  };

  return `<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${s.title}</title>
<meta name="description" content="${s.meta}">
<link rel="canonical" href="${url}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="#0a0c0b">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Navadurga Electricals">
<meta property="og:locale" content="en_IN">
<meta property="og:title" content="${s.title}">
<meta property="og:description" content="${s.meta}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/assets/img/${s.image}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500&display=swap">
<link rel="stylesheet" href="${R}assets/css/style.css">
<link rel="icon" href="${R}assets/favicon.svg" type="image/svg+xml">
<script type="application/ld+json">${JSON.stringify(serviceSchema)}</script>
<script type="application/ld+json">${JSON.stringify(crumbs)}</script>
<script type="application/ld+json">${JSON.stringify(faqSchema)}</script>
</head>
<body class="grain">
<a class="skip-link" href="#main">Skip to content</a>
<div class="progress" aria-hidden="true"></div>

<header class="site-header">
  <div class="wrap header__inner">
    <a class="brand" href="${R}index.html" aria-label="Navadurga Electricals home">
      <svg class="brand__mark" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect x="0.7" y="0.7" width="38.6" height="38.6" stroke="rgba(242,237,226,0.22)"/>
        <path d="M11.5 29.5V10.5L28.5 29.5V10.5" stroke="#c97a34" stroke-width="2.1"/>
        <rect x="26" y="26" width="4" height="4" fill="#e8a260"/>
      </svg>
      <span class="brand__name"><b>Navadurga</b><i>Electricals · Class I</i></span>
    </a>
    <nav class="nav" aria-label="Main navigation">
      <a href="${R}index.html">Home</a>
      <a href="${R}services.html" aria-current="page">Services</a>
      <a href="${R}projects.html">Projects</a>
      <a href="${R}about.html">About</a>
      <a href="${R}contact.html">Contact</a>
    </nav>
    <a class="header__tel" href="tel:${PHONE}" aria-label="Call Navadurga Electricals">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 4h4l2 5-2.5 1.5a12 12 0 006 6L15 14l5 2v4a1 1 0 01-1 1A17 17 0 013 5a1 1 0 011-1z"/></svg>
      ${PHONE_TXT}
    </a>
    <div class="header__cta"><a class="btn btn--copper" href="${R}contact.html#quote"><span>Get a quote</span></a></div>
    <button class="burger" aria-label="Open menu" aria-expanded="false" aria-controls="mobile-nav"><span></span><span></span></button>
  </div>
</header>

<div class="mobile-nav" id="mobile-nav">
  <a href="${R}index.html"><span>Home</span><span class="idx">01</span></a>
  <a href="${R}services.html"><span>Services</span><span class="idx">02</span></a>
  <a href="${R}projects.html"><span>Projects</span><span class="idx">03</span></a>
  <a href="${R}about.html"><span>About</span><span class="idx">04</span></a>
  <a href="${R}contact.html"><span>Contact</span><span class="idx">05</span></a>
  <div class="mv-foot">
    <a href="tel:${PHONE}">${PHONE_TXT}</a>
    <a href="mailto:info@navadurgaelectricals.com">info@navadurgaelectricals.com</a>
    <a class="btn btn--copper" href="${R}contact.html#quote"><span>Request a site visit</span></a>
  </div>
</div>

<main id="main">
  <section class="page-hero on-dark">
    <div class="page-hero__bg" aria-hidden="true"><img src="${R}assets/img/${s.image}" alt="" width="1184" height="880"></div>
    <div class="wrap">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="${R}index.html">Home</a><span>/</span><a href="${R}services.html">Services</a><span>/</span><span>${s.short}</span>
      </nav>
      <p class="eyebrow lt">${s.name}</p>
      <h1 class="mt-2">${s.h1}</h1>
      <p>${s.intro}</p>
      <div class="hero__actions">
        <a class="btn btn--copper" href="${R}contact.html#quote"><span>Get an itemised quote</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M7 17L17 7M17 7H8M17 7v9"/></svg></a>
        <a class="btn btn--ghost" href="tel:${PHONE}"><span>Call ${PHONE_TXT}</span></a>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="wrap" style="display:grid;grid-template-columns:1.65fr .95fr;gap:clamp(2rem,5vw,4.5rem);align-items:start;" id="svc-layout">
      <div class="prose">
        <p class="eyebrow">Scope of work</p>
        <h2 class="mt-1">What this service covers</h2>
        <p>Navadurga Electricals delivers ${s.name.toLowerCase()} as a single package: survey, design, supply, installation, testing and handover. Our teams work across Bengaluru and the districts of Karnataka for commercial, industrial, institutional and residential clients.</p>
        <ul class="ticks">
          ${s.bullets.map((b) => `<li>${b}</li>`).join("\n          ")}
        </ul>

        <h2>How the work runs</h2>
        <p>Four stages, each with a document you can review. Nothing moves to the next stage until the previous one is signed off.</p>
        ${s.scope.map(([h, p], i) => `<h3>${String(i + 1).padStart(2, "0")} — ${h}</h3>\n        <p>${p}</p>`).join("\n        ")}

        <h2>Specifications at a glance</h2>
        <table class="spec-table">
          <caption class="sr-only">${s.name} specifications</caption>
          <tbody>
            ${s.specs.map(([k, val]) => `<tr><th scope="row">${k}</th><td>${val}</td></tr>`).join("\n            ")}
          </tbody>
        </table>

        <h2>Why clients choose us for this</h2>
        <p>A Govt. authorised Class I contractor with 10+ years on site and 200+ projects handed over. Our supervisors are on our payroll, so the team that quotes the job is the team that builds it. Every package ends with test reports, as-built drawings and a warranty file.</p>
        <p>Need this priced against a drawing? Send the drawing on WhatsApp with your site area and we will return an itemised BOQ within 48 hours.</p>
        <div class="hero__actions" style="margin-top:1.6rem;">
          <a class="btn btn--copper" href="https://wa.me/${WA}?text=${encodeURIComponent("Hi Navadurga Electricals, I need a quote for " + s.name + ".")}" rel="noopener"><span>Send drawings on WhatsApp</span></a>
        </div>
      </div>

      <aside class="sticky-aside">
        <div class="aside-card">
          <h3>Get a quote</h3>
          <p class="small" style="color:#5d6560;margin-bottom:1rem;">Free site visit in Bengaluru. Reply in 48 hours.</p>
          <a class="btn btn--copper" href="tel:${PHONE}" style="width:100%;margin-bottom:.6rem;"><span>Call ${PHONE_TXT}</span></a>
          <a class="btn btn--ghost" href="${R}contact.html#quote" style="width:100%;"><span>Request a callback</span></a>
          <ul class="small mt-2" style="color:#5d6560;display:grid;gap:.5rem;">
            <li>✓ Govt. authorised Class I contractor</li>
            <li>✓ GSTIN 29DWLPS9412J1ZP</li>
            <li>✓ 24/7 emergency support</li>
          </ul>
        </div>
        <div class="aside-card">
          <h3>Other services</h3>
          <ul>${others(s.slug)}</ul>
        </div>
      </aside>
    </div>
  </section>

  <section class="section bone">
    <div class="wrap split" style="align-items:start;">
      <div>
        <p class="eyebrow">Questions</p>
        <h2 class="h2 mt-2">${s.short}, answered.</h2>
        <p class="lede mt-3">Still unclear on scope or price? Call and speak to an engineer — not a call centre.</p>
        <div class="mt-3">
          <a class="btn btn--copper" href="tel:${PHONE}"><span>Speak to an engineer</span></a>
        </div>
      </div>
      <div class="faq">
        ${s.faqs.map(([q, a]) => `<div class="faq__item">
          <button class="faq__q" type="button">${q}<span class="pm" aria-hidden="true"></span></button>
          <div class="faq__a"><div><p>${a}</p></div></div>
        </div>`).join("\n        ")}
      </div>
    </div>
  </section>

  <section class="section dark on-dark">
    <div class="wrap" style="display:flex;flex-wrap:wrap;gap:2rem;justify-content:space-between;align-items:end;">
      <div>
        <p class="eyebrow">Next step</p>
        <h2 class="h2 mt-2">Ready to price<br>your <span class="em">${s.short.toLowerCase()}</span> work?</h2>
      </div>
      <div style="display:flex;gap:.7rem;flex-wrap:wrap;">
        <a class="btn btn--copper" href="${R}contact.html#quote"><span>Request a quote</span></a>
        <a class="btn btn--ghost" href="${R}projects.html"><span>See our projects</span></a>
      </div>
    </div>
  </section>
</main>

<footer class="site-footer on-dark">
  <div class="wrap">
    <div class="footer__top">
      <div class="footer__brand">
        <a class="brand" href="${R}index.html" aria-label="Navadurga Electricals home">
          <svg class="brand__mark" viewBox="0 0 40 40" fill="none" aria-hidden="true">
            <rect x="0.7" y="0.7" width="38.6" height="38.6" stroke="rgba(242,237,226,0.22)"/>
            <path d="M11.5 29.5V10.5L28.5 29.5V10.5" stroke="#c97a34" stroke-width="2.1"/>
            <rect x="26" y="26" width="4" height="4" fill="#e8a260"/>
          </svg>
          <span class="brand__name"><b>Navadurga</b><i>Electricals · Class I</i></span>
        </a>
        <p>Govt. authorised Class I electrical and MEP contractor in Bengaluru, delivering power, plumbing and facility work across Karnataka since 2014.</p>
        <p class="mono" style="color:#7d857f;margin-top:1rem;">GSTIN 29DWLPS9412J1ZP</p>
      </div>
      <div class="footer__col">
        <h4>Company</h4>
        <ul>
          <li><a href="${R}about.html">About us</a></li>
          <li><a href="${R}projects.html">Projects</a></li>
          <li><a href="${R}services.html">Services</a></li>
          <li><a href="${R}contact.html">Contact</a></li>
          <li><a href="${R}contact.html#quote">Request a quote</a></li>
        </ul>
      </div>
      <div class="footer__col">
        <h4>Services</h4>
        <ul>
          ${services.map((x) => `<li><a href="${x.slug}.html">${x.short}</a></li>`).join("\n          ")}
        </ul>
      </div>
      <div class="footer__col">
        <h4>Contact</h4>
        <ul class="footer__contact">
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg><span>No. 433, 11th Block, 2nd 'D' Main, Second Stage, Nagarabhavi, Bengaluru 560072</span></li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 4h4l2 5-2.5 1.5a12 12 0 006 6L15 14l5 2v4a1 1 0 01-1 1A17 17 0 013 5a1 1 0 011-1z"/></svg><span><a href="tel:${PHONE}">${PHONE_TXT}</a><br><a href="tel:+917349034720">+91 73490 34720</a></span></li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg><span><a href="mailto:info@navadurgaelectricals.com">info@navadurgaelectricals.com</a></span></li>
        </ul>
      </div>
    </div>
    <div class="footer__word" aria-hidden="true">NAVADURGA</div>
    <div class="footer__bottom">
      <span>© <span data-year>2026</span> Navadurga Electricals. All rights reserved.</span>
      <nav aria-label="Legal">
        <a href="${R}privacy-policy.html">Privacy policy</a>
        <a href="${R}terms-conditions.html">Terms &amp; conditions</a>
        <a href="https://www.instagram.com/navadurga712" rel="noopener">Instagram</a>
      </nav>
    </div>
  </div>
</footer>

<div class="action-bar">
  <a href="tel:${PHONE}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 4h4l2 5-2.5 1.5a12 12 0 006 6L15 14l5 2v4a1 1 0 01-1 1A17 17 0 013 5a1 1 0 011-1z"/></svg>Call</a>
  <a class="primary" href="${R}contact.html#quote"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M7 17L17 7M17 7H8M17 7v9"/></svg>Get quote</a>
  <a href="https://wa.me/${WA}?text=${encodeURIComponent("Hi Navadurga Electricals, I need a quote for " + s.name + ".")}" rel="noopener"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 01-12.6 7.4L3 21l2.1-5.4A8.5 8.5 0 1121 11.5z"/></svg>WhatsApp</a>
</div>

<script src="${R}assets/js/main.js" defer></script>
</body>
</html>
`;
};

mkdirSync(new URL("../services/", import.meta.url), { recursive: true });
services.forEach((s) => {
  writeFileSync(new URL(`../services/${s.slug}.html`, import.meta.url), page(s), "utf8");
});
console.log(`Generated ${services.length} service pages.`);
