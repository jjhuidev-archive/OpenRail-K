#!/usr/bin/env node
/**
 * VWorld centerline을 bbox로 잘라 manual-rails에 저장 (OSM 공백 보강)
 * BBOX=south,west,north,east OUT_NAME=honam-goheung node scripts/extract-centerline-bbox.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const CENTERLINE = join(
  __dirname,
  "../public/data/korea-rail-centerline.geojson",
);
const OUT_DIR = join(__dirname, "../data/manual-rails");

const parts = (process.env.BBOX ?? "34.55,127.08,34.88,127.35")
  .split(",")
  .map(Number);
if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
  console.error("BBOX=south,west,north,east");
  process.exit(1);
}
const [south, west, north, east] = parts;
const outName = process.env.OUT_NAME ?? "centerline-bbox";

const raw = JSON.parse(readFileSync(CENTERLINE, "utf8"));
const features = [];

for (const f of raw.features ?? []) {
  const g = f.geometry;
  if (!g) continue;
  const lines =
    g.type === "LineString"
      ? [g.coordinates]
      : g.type === "MultiLineString"
        ? g.coordinates
        : [];
  for (const line of lines) {
    const clipped = line.filter(
      ([lng, lat]) => lng >= west && lng <= east && lat >= south && lat <= north,
    );
    if (clipped.length < 2) continue;
    features.push({
      type: "Feature",
      properties: {
        manualId: `centerline-${outName}-${features.length}`,
        region: outName,
        source: "vworld centerline clip",
      },
      geometry: { type: "LineString", coordinates: clipped },
    });
  }
}

const doc = { type: "FeatureCollection", features };
mkdirSync(OUT_DIR, { recursive: true });
const outPath = join(OUT_DIR, `${outName}.geojson`);
writeFileSync(outPath, `${JSON.stringify(doc, null, 2)}\n`);
console.log(`Wrote ${features.length} segments → ${outPath}`);