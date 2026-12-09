#!/usr/bin/env node
/** 경주~포항 인근 공통 3.54km chord 일괄 Steiner 교체 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildRailGraph, pathAlongRails } from "./lib/rail-graph.mjs";
import { haversineKm } from "./lib/geo.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const SNAPPED = join(root, "src/data/routes/snapped-paths.json");
const CENTERLINE = join(root, "public/data/korea-rail-centerline.geojson");
const OSM = join(root, "public/data/korea-rail-backdrop.geojson");
const GAP = join(root, "data/manual-rails/donghae-gyeongju-gap.geojson");

const ROUTES = [
  "conv-donghae-coast",
  "conv-yeongdong",
  "conv-yeongdong-full",
  "ktx-donghae",
];

const centerlineJson = JSON.parse(readFileSync(CENTERLINE, "utf8"));
const osmJson = JSON.parse(readFileSync(OSM, "utf8"));
const gapJson = JSON.parse(readFileSync(GAP, "utf8"));

function maxSeg(path) {
  let max = 0;
  for (let i = 0; i < path.length - 1; i++) {
    max = Math.max(max, haversineKm(path[i], path[i + 1]));
  }
  return max;
}

function clipFc(raw, south, west, north, east) {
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
      if (clipped.length >= 2) {
        features.push({
          type: "Feature",
          properties: {},
          geometry: { type: "LineString", coordinates: clipped },
        });
      }
    }
  }
  return features;
}

function steinerLeg(pA, pB) {
  const pad = 0.28;
  const south = Math.min(pA[1], pB[1]) - pad;
  const north = Math.max(pA[1], pB[1]) + pad;
  const west = Math.min(pA[0], pB[0]) - pad;
  const east = Math.max(pA[0], pB[0]) + pad;
  const fc = {
    type: "FeatureCollection",
    features: [
      ...clipFc(centerlineJson, south, west, north, east),
      ...clipFc(osmJson, south, west, north, east),
      ...gapJson.features,
    ],
  };
  const graph = buildRailGraph(fc);
  /** @type {[number, number][]} */
  const wps = [pA];
  for (let t = 1; t < 24; t++) {
    wps.push([
      pA[0] + ((pB[0] - pA[0]) * t) / 24,
      pA[1] + ((pB[1] - pA[1]) * t) / 24,
    ]);
  }
  wps.push(pB);
  return pathAlongRails(graph, wps, {
    steinerStepKm: 0.05,
    snapRadii: [0.1, 0.2, 0.4, 0.8, 1.5, 3, 6, 12, 25, 50],
  });
}

function findChordEdge(path, minKm = 3) {
  for (let i = 0; i < path.length - 1; i++) {
    const d = haversineKm(path[i], path[i + 1]);
    if (d >= minKm && path[i][0] > 129.2 && path[i][0] < 129.6 && path[i][1] > 36.3 && path[i][1] < 36.55) {
      return { i, d, pA: path[i], pB: path[i + 1] };
    }
  }
  return null;
}

const all = JSON.parse(readFileSync(SNAPPED, "utf8"));
let sample = null;

for (const routeId of ROUTES) {
  const path = all[routeId];
  if (!path?.length) continue;
  const hit = findChordEdge(path);
  if (!hit) {
    console.log(`${routeId}: no chord in box`);
    continue;
  }
  if (!sample) sample = hit;
  const leg = steinerLeg(hit.pA, hit.pB);
  const legMax = maxSeg(leg);
  if (legMax >= hit.d - 0.05) {
    console.log(`${routeId}: steiner failed ${hit.d.toFixed(2)} → leg ${legMax.toFixed(2)}`);
    continue;
  }
  const before = maxSeg(path);
  const merged = [...path.slice(0, hit.i + 1), ...leg.slice(1), ...path.slice(hit.i + 2)];
  const after = maxSeg(merged);
  all[routeId] = merged;
  console.log(`${routeId}: chord ${hit.d.toFixed(2)} → route max ${before.toFixed(2)} → ${after.toFixed(2)}`);
}

writeFileSync(SNAPPED, `${JSON.stringify(all, null, 2)}\n`);
console.log("saved");