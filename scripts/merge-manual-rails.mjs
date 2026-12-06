#!/usr/bin/env node
/**
 * data/manual-rails/*.geojson → public/data/korea-rail-backdrop.geojson 병합 (osmId 중복 스킵)
 */
import {
  readFileSync,
  writeFileSync,
  existsSync,
  readdirSync,
  mkdirSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const MANUAL_DIR = join(__dirname, "../data/manual-rails");
const OUT = join(__dirname, "../public/data/korea-rail-backdrop.geojson");

const replaceManual = process.argv.includes("--replace-manual");

const existing = existsSync(OUT)
  ? JSON.parse(readFileSync(OUT, "utf8"))
  : { type: "FeatureCollection", features: [] };

if (replaceManual) {
  const before = existing.features.length;
  existing.features = existing.features.filter(
    (f) =>
      f.properties?.region !== "manual" &&
      !String(f.properties?.manualId ?? "").startsWith("snap-spine-"),
  );
  console.log(
    `replace-manual: dropped ${before - existing.features.length} manual features`,
  );
}

const seen = new Set(
  existing.features.map((f) => f.properties?.osmId ?? f.properties?.manualId),
);

let added = 0;
if (!existsSync(MANUAL_DIR)) {
  console.log("No manual-rails dir");
  process.exit(0);
}

for (const name of readdirSync(MANUAL_DIR).filter((f) => f.endsWith(".geojson"))) {
  const raw = JSON.parse(readFileSync(join(MANUAL_DIR, name), "utf8"));
  for (const f of raw.features ?? []) {
    const key =
      f.properties?.osmId ??
      f.properties?.manualId ??
      `manual-${name}-${added}`;
    if (seen.has(key)) continue;
    seen.add(key);
    existing.features.push({
      ...f,
      properties: {
        region: "manual",
        ...f.properties,
        manualId: key,
      },
    });
    added++;
  }
}

existing.meta = {
  ...(existing.meta ?? {}),
  manualMergedAt: new Date().toISOString(),
  featureCount: existing.features.length,
};

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(existing));
console.log(`merge-manual-rails: +${added} (total ${existing.features.length})`);