#!/usr/bin/env node
/**
 * VWorld centerline clip → 단일 spine (파일별 최장 선분 2개 연결)
 * node scripts/build-gyeongbuk-vworld-spine.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const MANUAL = join(__dirname, "../data/manual-rails");
const CLIPS = [
  "gyeongbuk-gimcheon-jeomchon-clip.geojson",
  "gyeongbuk-jeomchon-yeongju-clip.geojson",
];
const OUT = join(MANUAL, "gyeongbuk-vworld-spine.geojson");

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

function longestLineString(path) {
  const doc = JSON.parse(readFileSync(join(MANUAL, path), "utf8"));
  let best = [];
  for (const f of doc.features ?? []) {
    const c = f.geometry?.coordinates;
    if (f.geometry?.type === "LineString" && c?.length > best.length) best = c;
  }
  if (!best.length) throw new Error(`No LineString in ${path}`);
  return best;
}

const chains = CLIPS.map(longestLineString);
let [a, b] = chains;
const joinOpts = [
  { d: haversineKm(a[a.length - 1], b[0]), chain: [...a, ...b.slice(1)] },
  { d: haversineKm(a[a.length - 1], b[b.length - 1]), chain: [...a, ...[...b].reverse().slice(1)] },
  { d: haversineKm(a[0], b[b.length - 1]), chain: [...b.slice(0, -1), ...a] },
  { d: haversineKm(a[0], b[0]), chain: [...[...b].reverse().slice(0, -1), ...a] },
].sort((x, y) => x.d - y.d);
const chain = joinOpts[0].chain;

let len = 0;
for (let i = 0; i < chain.length - 1; i++) len += haversineKm(chain[i], chain[i + 1]);

const doc = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: {
        manualId: "gyeongbuk-vworld-spine",
        region: "gyeongbuk-kimcheon-yeongju",
        source: CLIPS.join("+"),
        joinKm: Math.round(joinOpts[0].d * 1000) / 1000,
        lengthKm: Math.round(len * 10) / 10,
      },
      geometry: { type: "LineString", coordinates: chain },
    },
  ],
};

writeFileSync(OUT, `${JSON.stringify(doc, null, 2)}\n`);
console.log(
  `Wrote ${chain.length} pts · ${len.toFixed(1)} km (join ${joinOpts[0].d.toFixed(3)} km) → ${OUT}`,
);