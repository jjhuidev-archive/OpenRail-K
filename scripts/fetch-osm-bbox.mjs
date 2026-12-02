#!/usr/bin/env node
/**
 * 작은 bbox만 Overpass로 수집 (타일 실패 시 수동 재시도용)
 * node scripts/fetch-osm-bbox.mjs --south=36.55 --west=126.55 --north=36.75 --east=126.85 --tag=rail
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, "../public/data/korea-rail-backdrop.geojson");

const ENDPOINTS = [
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://overpass-api.de/api/interpreter",
];

function parseArgs() {
  const args = Object.fromEntries(
    process.argv.slice(2).map((a) => {
      const m = a.match(/^--(\w+)=(.+)$/);
      return m ? [m[1], m[2]] : [a.replace(/^--/, ""), true];
    }),
  );
  const south = Number(args.south);
  const west = Number(args.west);
  const north = Number(args.north);
  const east = Number(args.east);
  if (![south, west, north, east].every(Number.isFinite)) {
    console.error(
      "Usage: node scripts/fetch-osm-bbox.mjs --south=.. --west=.. --north=.. --east=.. [--tag=rail] [--region=custom]",
    );
    process.exit(1);
  }
  return {
    bbox: [south, west, north, east],
    tag: args.tag === "all" ? "rail|light_rail|narrow_gauge" : "rail",
    region: typeof args.region === "string" ? args.region : "bbox",
  };
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

const { bbox, tag, region } = parseArgs();
const [s, w, n, e] = bbox;
const area = (n - s) * (e - w);
if (area > 0.35) {
  console.warn(
    `bbox 면적 ${area.toFixed(2)}°² — 0.2°² 이하를 권장합니다. Overpass가 자주 끊깁니다.`,
  );
}

const existing = existsSync(OUT)
  ? JSON.parse(readFileSync(OUT, "utf8"))
  : { type: "FeatureCollection", features: [] };
const seen = new Set(existing.features.map((f) => f.properties?.osmId));

const q = `[out:json][timeout:180];
way["railway"~"^(${tag})$"](${s},${w},${n},${e});
out geom;`;

let added = 0;
for (let attempt = 0; attempt < 6; attempt++) {
  const endpoint = ENDPOINTS[attempt % ENDPOINTS.length];
  try {
    console.log(`bbox fetch try ${attempt + 1} (${endpoint})…`);
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "openrail-k/0.1",
      },
      body: `data=${encodeURIComponent(q)}`,
      signal: AbortSignal.timeout(300_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    for (const el of data.elements ?? []) {
      if (el.type !== "way" || !el.geometry || seen.has(el.id)) continue;
      seen.add(el.id);
      if (el.geometry.length < 2) continue;
      existing.features.push({
        type: "Feature",
        properties: {
          osmId: el.id,
          region,
          name: el.tags?.name ?? "",
        },
        geometry: {
          type: "LineString",
          coordinates: el.geometry.map((g) => [g.lon, g.lat]),
        },
      });
      added++;
    }
    break;
  } catch (err) {
    console.warn(err.message ?? err);
    await sleep(8000 + attempt * 4000);
  }
}

existing.meta = {
  ...(existing.meta ?? {}),
  updatedAt: new Date().toISOString(),
  featureCount: existing.features.length,
};
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(existing));
console.log(`Done: +${added} ways (total ${existing.features.length})`);