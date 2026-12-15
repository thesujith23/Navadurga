/* =========================================================
   Build-time helper: turns real Karnataka boundary data into
   compact SVG path strings for the coverage map.
   Run once: node tools/map-geo.mjs  ->  writes tools/map-data.mjs
   Data: Census 2011 district boundaries (udit-001/india-maps-data)
         and state boundaries (datameet/maps docs/data/geojson).
   ========================================================= */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const CACHE = join(process.env.TEMP || "/tmp", "nd-map-cache");
mkdirSync(CACHE, { recursive: true });

const SOURCES = {
  states: {
    url: "https://raw.githubusercontent.com/datameet/maps/master/docs/data/geojson/states.geojson",
    file: join(CACHE, "states.geojson"),
  },
  karnataka: {
    url: "https://raw.githubusercontent.com/udit-001/india-maps-data/main/geojson/states/karnataka.geojson",
    file: join(CACHE, "karnataka.geojson"),
  },
};

async function load(src) {
  if (!existsSync(src.file)) {
    const res = await fetch(src.url);
    if (!res.ok) throw new Error("Download failed: " + src.url + " " + res.status);
    writeFileSync(src.file, Buffer.from(await res.arrayBuffer()));
  }
  return JSON.parse(readFileSync(src.file, "utf8"));
}

const states = await load(SOURCES.states);
const karnataka = await load(SOURCES.karnataka);

/* ---------- projection ---------- */
const BOX = { w: 520, h: 340 };
const centreLon = 76.315;
const centreLat = 15.05;

// Karnataka district bbox -> fit inside a 168 x 270 px window, centred in the box.
let minLon = 999, maxLon = -999, minLat = 999, maxLat = -999;
const eachCoord = (geom, fn) => {
  const walk = (c) => {
    if (typeof c[0] === "number") fn(c);
    else c.forEach(walk);
  };
  if (geom.type === "Polygon") geom.coordinates.forEach((ring) => ring.forEach(fn));
  else if (geom.type === "MultiPolygon") geom.coordinates.forEach((poly) => poly.forEach((ring) => ring.forEach(fn)));
};
karnataka.features.forEach((f) => eachCoord(f.geometry, ([lon, lat]) => {
  if (lon < minLon) minLon = lon;
  if (lon > maxLon) maxLon = lon;
  if (lat < minLat) minLat = lat;
  if (lat > maxLat) maxLat = lat;
}));

const midLat = (minLat + maxLat) / 2;
const ky = Math.cos((midLat * Math.PI) / 180);
const SCALE = Math.min(168 / ((maxLon - minLon) * ky), 270 / (maxLat - minLat));
const PX0 = 260 - ((minLon + maxLon) / 2 - centreLon) * ky * SCALE * 0;
const project = ([lon, lat]) => [
  260 + (lon - centreLon) * ky * SCALE,
  170 - (lat - centreLat) * SCALE,
];

/* ---------- geometry helpers ---------- */
const dp = (pts, tol) => {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  const tol2 = tol * tol;
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay;
    const len2 = dx * dx + dy * dy;
    let maxD = -1, idx = -1;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = pts[i];
      let t = len2 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
      t = Math.max(0, Math.min(1, t));
      const ex = ax + t * dx - px, ey = ay + t * dy - py;
      const d2 = ex * ex + ey * ey;
      if (d2 > maxD) { maxD = d2; idx = i; }
    }
    if (maxD > tol2 && idx > 0) {
      keep[idx] = 1;
      stack.push([a, idx], [idx, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
};

const f1 = (v) => (Math.round(v * 10) / 10).toString().replace(/^(-?)0\./, "$1.");
const ringPath = (ring) => "M" + ring.map(([x, y]) => f1(x) + " " + f1(y)).join("L") + "Z";

// Sutherland-Hodgman clip against a lon/lat rectangle (keeps neighbour states small).
const clipRect = (ring, win) => {
  const edges = [
    [(p) => p[0] >= win.minLon, (a, b) => { const t = (win.minLon - a[0]) / (b[0] - a[0]); return [win.minLon, a[1] + t * (b[1] - a[1])]; }],
    [(p) => p[0] <= win.maxLon, (a, b) => { const t = (win.maxLon - a[0]) / (b[0] - a[0]); return [win.maxLon, a[1] + t * (b[1] - a[1])]; }],
    [(p) => p[1] >= win.minLat, (a, b) => { const t = (win.minLat - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), win.minLat]; }],
    [(p) => p[1] <= win.maxLat, (a, b) => { const t = (win.maxLat - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), win.maxLat]; }],
  ];
  let out = ring;
  for (const [inside, cut] of edges) {
    const input = out;
    out = [];
    for (let i = 0; i < input.length; i++) {
      const a = input[i], b = input[(i + input.length - 1) % input.length];
      const ia = inside(a), ib = inside(b);
      if (ia) {
        if (!ib) out.push(cut(b, a));
        out.push(a);
      } else if (ib) out.push(cut(b, a));
    }
    if (!out.length) break;
  }
  return out;
};

const polygonsOf = (geom) => (geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates);
const simplifyRing = (ring, tol) => {
  // closed ring: split at the point farthest from the first point, simplify both halves
  const pts = ring.map(project);
  if (pts.length < 5) return pts;
  let far = 0, best = -1;
  for (let i = 1; i < pts.length; i++) {
    const d = (pts[i][0] - pts[0][0]) ** 2 + (pts[i][1] - pts[0][1]) ** 2;
    if (d > best) { best = d; far = i; }
  }
  const a = dp(pts.slice(0, far + 1), tol);
  const b = dp(pts.slice(far), tol);
  return a.concat(b.slice(1));
};

/* ---------- districts (Census 2011) ---------- */
let districtLines = [];
let landParts = [];
for (const feat of karnataka.features) {
  for (const poly of polygonsOf(feat.geometry)) {
    for (let r = 0; r < poly.length; r++) {
      // Keep the biggest ring per district as the land; small islands stay as thin outlines only.
      const ring = simplifyRing(poly[r], r === 0 || poly[r].length < 40 ? 0.55 : 1.4);
      if (ring.length < 3) continue;
      districtLines.push(ringPath(ring));
      if (r === 0) landParts.push(ringPath(ring));
    }
  }
}

/* ---------- state outline + neighbours (datameet) ---------- */
const want = ["Karnataka", "Kerala", "Tamil Nadu", "Andhra Pradesh", "Telangana", "Maharashtra", "Goa", "Puducherry"];
const win = { minLon: 72.7, maxLon: 80.2, minLat: 10.4, maxLat: 19.4 };
let stateOutline = "";
let neighbours = [];
for (const feat of states.features) {
  const name = feat.properties.ST_NM;
  if (!want.includes(name)) continue;
  for (const poly of polygonsOf(feat.geometry)) {
    for (let r = 0; r < poly.length; r++) {
      let ring = poly[r];
      if (name !== "Karnataka") {
        ring = clipRect(ring, win);
        if (ring.length < 4) continue;
        // drop tiny neighbour fragments
        let minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
        ring.forEach(([x, y]) => { minx = Math.min(minx, x); maxx = Math.max(maxx, x); miny = Math.min(miny, y); maxy = Math.max(maxy, y); });
        if (maxx - minx < 0.05 && maxy - miny < 0.05) continue;
      }
      const pts = simplifyRing(ring, name === "Karnataka" ? 0.4 : 1.1);
      if (pts.length < 3) continue;
      if (name === "Karnataka") stateOutline += ringPath(pts);
      else neighbours.push({ name, d: ringPath(pts) });
    }
  }
}

/* ---------- cities (real lon/lat) ---------- */
const RAW_CITIES = [
  ["Bengaluru", 77.5946, 12.9716],
  ["Mangaluru", 74.856, 12.9141],
  ["Karkala", 74.992, 13.214],
  ["Hassan", 76.1004, 13.0068],
  ["Mandya", 76.8951, 12.5218],
  ["Mysuru", 76.6394, 12.2958],
  ["Tumakuru", 77.101, 13.3392],
  ["Ramanagara", 77.28, 12.7111],
  ["Kolar", 78.1325, 13.1362],
];
const cities = RAW_CITIES.map(([name, lon, lat]) => {
  const [x, y] = project([lon, lat]);
  return { name, x: +x.toFixed(1), y: +y.toFixed(1) };
});

/* ---------- road corridors (real highways through real towns) ---------- */
const smooth = (pts) => {
  // Catmull-Rom spline -> cubic Bezier path
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f1(c1[0])} ${f1(c1[1])} ${f1(c2[0])} ${f1(c2[1])} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return d;
};
const RAW_ROADS = [
  // NH 75: Bengaluru - Hoskote - Kolar
  [[77.5946, 12.9716], [77.798, 13.0707], [78.1325, 13.1362]],
  // NH 48: Bengaluru - Nelamangala - Kyathsandra - Tumakuru
  [[77.5946, 12.9716], [77.3937, 13.0996], [77.215, 13.215], [77.101, 13.3392]],
  // NH 75: Bengaluru - Kunigal - Channarayapatna - Hassan - Sakleshpur - Gundya - Ujire - Bantwal - Mangaluru
  [[77.5946, 12.9716], [77.3937, 13.0996], [77.025, 13.021], [76.39, 12.905], [76.1004, 13.0068], [75.785, 12.941], [75.52, 12.83], [75.33, 12.99], [75.03, 12.89], [74.856, 12.9141]],
  // NH 169: Mangaluru - Moodbidri - Karkala
  [[74.856, 12.9141], [74.995, 13.07], [74.992, 13.214]],
  // NH 275: Bengaluru - Kengeri - Bidadi - Ramanagara - Channapatna - Maddur - Mandya - Srirangapatna - Mysuru
  [[77.5946, 12.9716], [77.485, 12.908], [77.38, 12.8], [77.28, 12.7111], [77.205, 12.651], [77.045, 12.584], [76.8951, 12.5218], [76.69, 12.418], [76.6394, 12.2958]],
];
const roads = RAW_ROADS.map((r) => smooth(r.map(project)));

/* ---------- write module ---------- */
const out = `/* Generated by tools/map-geo.mjs. Do not edit by hand.
   Sources: Census 2011 district boundaries (udit-001/india-maps-data),
   state boundaries (datameet/maps). Coordinates are lon/lat projected into a 520x340 box. */
export const MAP_VIEW = { w: ${BOX.w}, h: ${BOX.h} };
export const MAP_SCALE = ${SCALE.toFixed(4)};
export const STATE_OUTLINE = ${JSON.stringify(stateOutline)};
export const STATE_LAND = ${JSON.stringify(landParts.join(""))};
export const DISTRICTS = ${JSON.stringify(districtLines.join(""))};
export const NEIGHBOURS = ${JSON.stringify(neighbours.map((n) => n.d).join(""))};
export const CITIES = ${JSON.stringify(cities)};
export const ROADS = ${JSON.stringify(roads)};
`;
writeFileSync(join(HERE, "map-data.mjs"), out);
console.log(
  "map-data.mjs written:",
  "land", (landParts.join("").length / 1024).toFixed(1) + "kB",
  "districts", (districtLines.join("").length / 1024).toFixed(1) + "kB",
  "outline", (stateOutline.length / 1024).toFixed(1) + "kB",
  "neighbours", (neighbours.map((n) => n.d).join("").length / 1024).toFixed(1) + "kB"
);
console.log("cities", JSON.stringify(cities));
console.log("karnataka bbox lon", minLon.toFixed(2), maxLon.toFixed(2), "lat", minLat.toFixed(2), maxLat.toFixed(2), "scale", SCALE.toFixed(2));
