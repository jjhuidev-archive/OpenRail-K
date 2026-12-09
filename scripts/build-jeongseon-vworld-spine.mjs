#!/usr/bin/env node
/** jeongseon-clip 최장 LineString → spine */
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const MANUAL = join(dirname(fileURLToPath(import.meta.url)), "../data/manual-rails");
const doc = JSON.parse(
  readFileSync(join(MANUAL, "jeongseon-clip.geojson"), "utf8"),
);
let best = [];
for (const f of doc.features ?? []) {
  const c = f.geometry?.coordinates;
  if (f.geometry?.type === "LineString" && c?.length > best.length) best = c;
}
if (best.length < 2) process.exit(1);
writeFileSync(
  join(MANUAL, "jeongseon-vworld-spine.geojson"),
  JSON.stringify(
    {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: { manualId: "jeongseon-vworld-spine", source: "jeongseon-clip" },
          geometry: { type: "LineString", coordinates: best },
        },
      ],
    },
    null,
    2,
  ),
);
console.log(`jeongseon spine ${best.length} pts`);