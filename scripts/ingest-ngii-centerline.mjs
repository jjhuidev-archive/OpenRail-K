#!/usr/bin/env node
/**
 * 국토지리정보원 국가기본도 철도중심선(시도별 SHP) → public/data/korea-rail-centerline.geojson
 *
 * NGII_DIR="/path/국가기본도_철도중심선" node scripts/ingest-ngii-centerline.mjs
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import proj4 from "proj4";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, "../public/data/korea-rail-centerline.geojson");
const srcDir =
  process.env.NGII_DIR ??
  join(process.env.HOME ?? "", "Downloads/국가기본도_철도중심선");

proj4.defs(
  "EPSG:5179",
  "+proj=tmerc +lat_0=38 +lon_0=127.5 +k=0.9996 +x_0=1000000 +y_0=2000000 +ellps=GRS80 +units=m +no_defs",
);

function toLngLat(x, y) {
  const [lng, lat] = proj4("EPSG:5179", "EPSG:4326", [x, y]);
  return [Math.round(lng * 1e6) / 1e6, Math.round(lat * 1e6) / 1e6];
}

/** 지하철·관광 궤도는 여객철도 지도 바탕에서 뺀다. 선로명에 여객 노선이 섞여 있으면 남긴다. */
function keepForPassengerMap(name) {
  const raw = (name ?? "").trim();
  if (!raw) return true;
  if (/레일바이크|스키|리조트|PRT|시험선|삭도|케이블|모노레일/.test(raw)) return false;
  const parts = raw.split(",").map((part) => part.trim()).filter(Boolean);
  return parts.some((part) => {
    if (/지하철|도시철도|경전철|자기부상/.test(part) && !/일산선|과천선|안산선|수인선|분당선|경의선|경인선/.test(part)) {
      return false;
    }
    if (/^\d호선$/.test(part)) return false;
    if (/호선$/.test(part) && !/일산선|과천선|안산선/.test(part)) return false;
    return /선$|철도$|KTX|고속/.test(part);
  });
}

const py = spawnSync("python3", [join(__dirname, "ingest-ngii-centerline.py")], {
  env: { ...process.env, NGII_DIR: srcDir },
  encoding: "utf8",
  maxBuffer: 512 * 1024 * 1024,
});
if (py.stderr) process.stderr.write(py.stderr);
if (py.status !== 0) {
  console.error(py.error ?? `python exit ${py.status}`);
  process.exit(py.status ?? 1);
}

const raw = JSON.parse(py.stdout);
const features = [];
const names = new Map();
let dropped = 0;

for (const feature of raw.features) {
  const name = feature.properties?.name ?? "";
  if (!keepForPassengerMap(name)) {
    dropped++;
    continue;
  }
  const convertLine = (line) => line.map(([x, y]) => toLngLat(x, y));
  const geometry =
    feature.geometry.type === "LineString"
      ? { type: "LineString", coordinates: convertLine(feature.geometry.coordinates) }
      : {
          type: "MultiLineString",
          coordinates: feature.geometry.coordinates.map(convertLine),
        };
  names.set(name || "(이름없음)", (names.get(name || "(이름없음)") ?? 0) + 1);
  features.push({
    type: "Feature",
    properties: {
      source: "ngii-centerline",
      name,
      rlroadSe: feature.properties.rlroadSe,
      rlwtySe: feature.properties.rlwtySe,
      nfId: feature.properties.nfId,
    },
    geometry,
  });
}

const collection = {
  type: "FeatureCollection",
  features,
  meta: {
    source: "ngii-rail-centerline",
    asOf: "2026-07",
    updatedAt: new Date().toISOString(),
    featureCount: features.length,
    droppedNonPassenger: dropped,
    srcDir,
  },
};

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(collection));
console.log(`Wrote ${features.length} features (dropped ${dropped}) → ${OUT}`);
const listed = [...names.entries()].sort((a, b) => a[0].localeCompare(b[0], "ko"));
console.log(`names ${listed.length}`);
for (const [name, count] of listed) console.log(`${String(count).padStart(5)} ${name}`);
