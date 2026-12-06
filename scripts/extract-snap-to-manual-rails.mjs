#!/usr/bin/env node
/**
 * 스냅된 노선 궤적을 manual-rails GeoJSON으로 덤프 (OSM 백드롭 공백 보강)
 * ROUTE_ID=conv-honam-branch node scripts/extract-snap-to-manual-rails.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const routeId = process.env.ROUTE_ID ?? "conv-honam-branch";
const step = Math.max(1, Number(process.env.SNAP_DECIMATE_STEP ?? 6));
const SNAPPED = join(__dirname, "../src/data/routes/snapped-paths.json");
const OUT_DIR = join(__dirname, "../data/manual-rails");
const OUT = join(OUT_DIR, `${routeId}-snapped-spine.geojson`);

const snapped = JSON.parse(readFileSync(SNAPPED, "utf8"));
const raw = snapped[routeId];
if (!raw?.length || raw.length < 2) {
  console.error(`No snap path for ${routeId}`);
  process.exit(1);
}

const coords = raw.filter(
  (_, i) => i === 0 || i === raw.length - 1 || i % step === 0,
);

const doc = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: {
        manualId: `snap-spine-${routeId}`,
        region: "honam-gyeongjeon-spine",
        source: "vworld centerline snap export",
        routeId,
      },
      geometry: { type: "LineString", coordinates: coords },
    },
  ],
};

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(OUT, `${JSON.stringify(doc, null, 2)}\n`);
console.log(
  `Wrote ${coords.length} points (decimate step ${step}, was ${raw.length}) → ${OUT}`,
);