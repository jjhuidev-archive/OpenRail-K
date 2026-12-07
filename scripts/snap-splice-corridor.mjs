#!/usr/bin/env node
/**
 * 앵커 역 이후~경로 끝을 manual-rails corridor LineString으로 교체 (join gap ≤2km 가드)
 *
 * npx tsx scripts/snap-splice-corridor.mjs <routeId> <anchorStationId> <corridorGeojsonName>
 *   corridorGeojsonName: data/manual-rails/<name>.geojson (확장자 생략 가능)
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const OUT = join(root, "src/data/routes/snapped-paths.json");
const MANUAL = join(root, "data/manual-rails");

const [, , routeId, anchorId, corridorName] = process.argv;
if (!routeId || !anchorId || !corridorName) {
  console.error(
    "Usage: npx tsx scripts/snap-splice-corridor.mjs <route> <anchorStationId> <corridorFileBase>",
  );
  process.exit(1);
}

const file = corridorName.endsWith(".geojson")
  ? join(MANUAL, corridorName)
  : join(MANUAL, `${corridorName}.geojson`);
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

const station = allStations.find((s) => s.id === anchorId);
if (!station) {
  console.error(`Unknown anchor ${anchorId}`);
  process.exit(1);
}
const anchor = [station.geo.lng, station.geo.lat];

const corridor = JSON.parse(readFileSync(file, "utf8"));
const line = corridor.features[0]?.geometry?.coordinates;
if (!line?.length) {
  console.error("Corridor has no LineString");
  process.exit(1);
}

const all = JSON.parse(readFileSync(OUT, "utf8"));
const base = all[routeId];
if (!base?.length) {
  console.error(`No path for ${routeId}`);
  process.exit(1);
}

const beforeMax = maxSeg(base);
const { idx: start, distKm: anchorDist } = nearestIdx(base, anchor);
if (anchorDist > 2) {
  console.error(`Anchor ${anchorId} too far from path (${anchorDist.toFixed(2)} km)`);
  process.exit(1);
}
const end = base.length - 1;

const js = nearestOnLine(line, base[start]);
const je = nearestOnLine(line, base[end]);
const [lo, hi] = js.idx <= je.idx ? [js.idx, je.idx] : [je.idx, js.idx];
let mid = line.slice(lo, hi + 1);
if (js.idx > je.idx) mid = [...mid].reverse();

const prefix = base.slice(0, start + 1);
let g1 = haversineKm(prefix[prefix.length - 1], mid[0]);
let g2 = haversineKm(mid[mid.length - 1], base[end]);
if (g1 > 2 || g2 > 2) {
  console.error(`Join gaps ${g1.toFixed(2)} / ${g2.toFixed(2)} km — abort`);
  process.exit(1);
}
if (g1 < 0.05) mid = mid.slice(1);
let suffix = base.slice(end);
if (haversineKm(mid[mid.length - 1], suffix[0]) < 0.05) suffix = suffix.slice(1);

const merged = [...prefix, ...mid, ...suffix];
const afterMax = maxSeg(merged);
if (afterMax > beforeMax + 0.05) {
  console.error(`Worse max ${beforeMax.toFixed(2)} → ${afterMax.toFixed(2)} km`);
  process.exit(2);
}

all[routeId] = merged;
writeFileSync(OUT, `${JSON.stringify(all, null, 2)}\n`);
console.log(
  `OK ${routeId}: max ${beforeMax.toFixed(2)}→${afterMax.toFixed(2)} km, ${base.length}→${merged.length} pts (${corridorName})`,
);