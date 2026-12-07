#!/usr/bin/env node
/**
 * snapped-paths에서 역 두 개 사이 구간을 manual-rails로 추출
 * npx tsx scripts/extract-snap-segment.mjs <sourceRouteId> <fromId> <toId> <outName> [decimateStep]
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, "../data/manual-rails");
const SNAPPED = join(__dirname, "../src/data/routes/snapped-paths.json");

const [, , sourceRouteId, fromId, toId, outName, decimateStepRaw] =
  process.argv;
const step = Math.max(1, Number(decimateStepRaw ?? 4));

if (!sourceRouteId || !fromId || !toId || !outName) {
  console.error(
    "Usage: npx tsx scripts/extract-snap-segment.mjs <route> <fromId> <toId> <outName> [step]",
  );
  process.exit(1);
}

const { allStations } = await import("../src/data/stations/index.ts");
function coord(id) {
  const s = allStations.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown station ${id}`);
  return [s.geo.lng, s.geo.lat];
}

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

const snap = JSON.parse(readFileSync(SNAPPED, "utf8"));
const path = snap[sourceRouteId];
if (!path?.length) {
  console.error(`No snap for ${sourceRouteId}`);
  process.exit(1);
}

const i0 = nearestIdx(path, coord(fromId));
const i1 = nearestIdx(path, coord(toId));
if (i0.distKm > 2 || i1.distKm > 2) {
  console.error(
    `Station far from path: ${fromId} ${i0.distKm.toFixed(2)} km, ${toId} ${i1.distKm.toFixed(2)} km`,
  );
  process.exit(1);
}

let slice;
if (i0.idx <= i1.idx) {
  slice = path.slice(i0.idx, i1.idx + 1);
} else {
  slice = path.slice(i1.idx, i0.idx + 1).reverse();
}

const coords = slice.filter(
  (_, i) => i === 0 || i === slice.length - 1 || i % step === 0,
);

const manualId = `snap-segment-${outName}`;
const doc = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: {
        manualId,
        region: outName,
        source: `${sourceRouteId} ${fromId}→${toId}`,
      },
      geometry: { type: "LineString", coordinates: coords },
    },
  ],
};

mkdirSync(OUT_DIR, { recursive: true });
const outPath = join(OUT_DIR, `${outName}.geojson`);
writeFileSync(outPath, `${JSON.stringify(doc, null, 2)}\n`);
console.log(
  `Wrote ${coords.length} pts (${fromId}→${toId} idx ${i0.idx}..${i1.idx}) → ${outPath}`,
);