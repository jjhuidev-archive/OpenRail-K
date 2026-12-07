#!/usr/bin/env node
/**
 * 역 두 개 사이 구간만 manual spine(또는 corridor) LineString으로 교체
 * npx tsx scripts/snap-splice-between.mjs <routeId> <fromId> <toId> <spineFileBase>
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const OUT = join(root, "src/data/routes/snapped-paths.json");
const MANUAL = join(root, "data/manual-rails");

const [, , routeId, fromId, toId, spineName] = process.argv;
if (!routeId || !fromId || !toId || !spineName) {
  console.error(
    "Usage: npx tsx scripts/snap-splice-between.mjs <route> <fromId> <toId> <spineBase>",
  );
  process.exit(1);
}

const file = spineName.endsWith(".geojson")
  ? join(MANUAL, spineName)
  : join(MANUAL, `${spineName}.geojson`);
if (!existsSync(file)) {
  console.error(`Missing ${file}`);
  process.exit(1);
}

const { allStations } = await import("../src/data/stations/index.ts");

function haversineKm(a, b) {
  const R = 6371;
  const [lng1, lat1] = a;
  const [lng2, lat2] = b;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

function maxSeg(path) {
  let max = 0;
  for (let i = 0; i < path.length - 1; i++) {
    max = Math.max(max, haversineKm(path[i], path[i + 1]));
  }
  return max;
}

function nearestIdx(path, c) {
  let best = Infinity;
  let idx = 0;
  for (let i = 0; i < path.length; i++) {
    const d = haversineKm(path[i], c);
    if (d < best) {
      best = d;
      idx = i;
    }
  }
  return { idx, distKm: best };
}

function nearestOnLine(line, c) {
  let best = Infinity;
  let idx = 0;
  for (let i = 0; i < line.length; i++) {
    const d = haversineKm(line[i], c);
    if (d < best) {
      best = d;
      idx = i;
    }
  }
  return { idx, distKm: best };
}

function coord(id) {
  const s = allStations.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown ${id}`);
  return [s.geo.lng, s.geo.lat];
}

const spine = JSON.parse(readFileSync(file, "utf8")).features[0]?.geometry
  ?.coordinates;
if (!spine?.length) {
  console.error("Spine has no coordinates");
  process.exit(1);
}

const all = JSON.parse(readFileSync(OUT, "utf8"));
const base = all[routeId];
if (!base?.length) process.exit(1);

const beforeMax = maxSeg(base);
const a = nearestIdx(base, coord(fromId));
const b = nearestIdx(base, coord(toId));
if (a.distKm > 2 || b.distKm > 2) {
  console.error(
    `Anchor too far: ${fromId} ${a.distKm.toFixed(2)} km, ${toId} ${b.distKm.toFixed(2)} km`,
  );
  process.exit(1);
}
const [start, end] = a.idx <= b.idx ? [a.idx, b.idx] : [b.idx, a.idx];

const js = nearestOnLine(spine, base[start]);
const je = nearestOnLine(spine, base[end]);
const [lo, hi] = js.idx <= je.idx ? [js.idx, je.idx] : [je.idx, js.idx];
let mid = spine.slice(lo, hi + 1);
if (js.idx > je.idx) mid = [...mid].reverse();

const prefix = base.slice(0, start + 1);
let suffix = base.slice(end);
let g1 = haversineKm(prefix[prefix.length - 1], mid[0]);
let g2 = haversineKm(mid[mid.length - 1], suffix[0]);
if (g1 > 2 || g2 > 2) {
  console.error(`Join gaps ${g1.toFixed(2)} / ${g2.toFixed(2)} km — abort`);
  process.exit(1);
}
if (g1 < 0.05) mid = mid.slice(1);
if (g2 < 0.05) suffix = suffix.slice(1);

const merged = [...prefix, ...mid, ...suffix];
const afterMax = maxSeg(merged);
if (afterMax > beforeMax + 0.05) {
  console.error(`Worse ${beforeMax.toFixed(2)} → ${afterMax.toFixed(2)} km`);
  process.exit(2);
}

all[routeId] = merged;
writeFileSync(OUT, `${JSON.stringify(all, null, 2)}\n`);
console.log(
  `OK ${routeId} [${fromId}..${toId}]: max ${beforeMax.toFixed(2)}→${afterMax.toFixed(2)} km, ${base.length}→${merged.length} pts`,
);