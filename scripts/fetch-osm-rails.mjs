#!/usr/bin/env node
/**
 * 지역별 OSM 철도 수집 → public/data/korea-rail-backdrop.geojson
 * (6단계: 전국 선로 백드롭. API 대기 시 자동 재시도)
 */
import { writeFileSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, "../public/data/korea-rail-backdrop.geojson");

/** Overpass bbox: [south, west, north, east] */
const REGIONS = [
  { name: "capital", bbox: [37.25, 126.65, 37.85, 127.55] },
  { name: "chungcheong", bbox: [36.0, 126.8, 37.2, 127.9] },
  { name: "honam", bbox: [34.5, 126.0, 36.2, 127.8] },
  { name: "yeongnam", bbox: [34.8, 127.5, 36.5, 129.6] },
  /** 영덕~삼척 신설 동해선: yeongnam(북한 36.5)·gangwon(남한 37.0) 사이 공백 */
  { name: "donghae-coast", bbox: [36.35, 128.85, 37.25, 129.65] },
  { name: "gangwon", bbox: [37.0, 127.4, 38.6, 129.0] },
];

const ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

function query(bbox) {
  const [s, w, n, e] = bbox;
  return `[out:json][timeout:55];
way["railway"~"^(rail|light_rail|narrow_gauge)$"](${s},${w},${n},${e});
out geom;`;
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

const existing = existsSync(OUT)
  ? JSON.parse(readFileSync(OUT, "utf8"))
  : { type: "FeatureCollection", features: [] };
const seen = new Set(existing.features.map((f) => f.properties?.osmId));
const regionsDone = new Set(
  existing.features.map((f) => f.properties?.region).filter(Boolean),
);

/** @type {typeof existing.features} */
const persisted = [...existing.features];
let regionAdded = 0;

function flushCollection() {
  const collection = {
    type: "FeatureCollection",
    features: persisted,
    meta: {
      updatedAt: new Date().toISOString(),
      featureCount: persisted.length,
    },
  };
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(collection));
}

for (const region of REGIONS) {
  if (regionsDone.has(region.name)) {
    console.log(`Skip ${region.name} (already in file)`);
    continue;
  }
  let attempts = 0;
  let endpointIdx = 0;
  while (attempts < 5) {
    attempts++;
    const endpoint = ENDPOINTS[endpointIdx % ENDPOINTS.length];
    endpointIdx++;
    try {
      console.log(`Fetch ${region.name} (try ${attempts}, ${endpoint})…`);
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": "openrail-k/0.1",
        },
        body: `data=${encodeURIComponent(query(region.bbox))}`,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      regionAdded = 0;
      for (const el of data.elements ?? []) {
        if (el.type !== "way" || !el.geometry || seen.has(el.id)) continue;
        seen.add(el.id);
        if (el.geometry.length < 2) continue;
        const feature = {
          type: "Feature",
          properties: {
            osmId: el.id,
            region: region.name,
            name: el.tags?.name ?? "",
          },
          geometry: {
            type: "LineString",
            coordinates: el.geometry.map((g) => [g.lon, g.lat]),
          },
        };
        persisted.push(feature);
        regionAdded++;
      }
      flushCollection();
      console.log(`${region.name}: +${regionAdded} ways (total ${persisted.length})`);
      break;
    } catch (err) {
      console.warn(region.name, err);
      await sleep(4000 * attempts);
    }
  }
  await sleep(3000);
}

console.log(`Done → ${OUT} (${persisted.length} ways)`);