#!/usr/bin/env node
/**
 * 역·via 좌표를 잇는 corridor spine → data/manual-rails (그래프 단절 보강)
 * WAYPOINTS=id1,id2,... OUT_NAME=foo STEP_KM=0.35 node scripts/build-corridor-manual-rail.mjs
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { densifyPath } from "./lib/geo.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, "../data/manual-rails");

const ids = (process.env.WAYPOINTS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const outName = process.env.OUT_NAME ?? "corridor";
const stepKm = Number(process.env.STEP_KM ?? 0.35);

if (ids.length < 2) {
  console.error("WAYPOINTS=id1,id2,... required");
  process.exit(1);
}

const { allStations } = await import("../src/data/stations/index.ts");
const { viaCatalog } = await import("../src/data/via-catalog.ts");

function resolve(id) {
  const st = allStations.find((s) => s.id === id);
  if (st) return [st.geo.lng, st.geo.lat];
  const via = viaCatalog[id];
  if (via) return [via.geo.lng, via.geo.lat];
  throw new Error(`Unknown id ${id}`);
}

const waypoints = ids.map(resolve);
const coords = densifyPath(waypoints, stepKm);
const manualId = `corridor-${outName}`;
const doc = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: {
        manualId,
        region: outName,
        source: `corridor ${ids.join("→")}`,
      },
      geometry: { type: "LineString", coordinates: coords },
    },
  ],
};

mkdirSync(OUT_DIR, { recursive: true });
const outPath = join(OUT_DIR, `${outName}.geojson`);
writeFileSync(outPath, `${JSON.stringify(doc, null, 2)}\n`);
console.log(`Wrote ${coords.length} points → ${outPath}`);