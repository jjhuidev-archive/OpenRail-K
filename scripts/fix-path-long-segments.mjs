#!/usr/bin/env node
/**
 * snapped-paths에서 구간별 Steiner 재라우팅 (개선 시에만 적용)
 * ROUTE_ID=conv-foo node scripts/fix-path-long-segments.mjs
 * ROUTE_ALL=1 — max>3km인 노선만 (전구간 덮어쓰기 아님, 병목 엣지만)
 */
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

const centerlineJson = JSON.parse(readFileSync(CENTERLINE, "utf8"));
const osmJson = JSON.parse(readFileSync(OSM, "utf8"));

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

function loadGraphForSegment(pA, pB) {
  const pad = 0.22;
  const south = Math.min(pA[1], pB[1]) - pad;
  const north = Math.max(pA[1], pB[1]) + pad;
  const west = Math.min(pA[0], pB[0]) - pad;
  const east = Math.max(pA[0], pB[0]) + pad;
  return buildRailGraph({
    type: "FeatureCollection",
    features: [
      ...clipFc(centerlineJson, south, west, north, east),
      ...clipFc(osmJson, south, west, north, east),
    ],
  });
}

function steinerLeg(graph, pA, pB) {
  /** @type {[number, number][]} */
  const wps = [pA];
  for (let t = 1; t < 20; t++) {
    wps.push([
      pA[0] + ((pB[0] - pA[0]) * t) / 20,
      pA[1] + ((pB[1] - pA[1]) * t) / 20,
    ]);
  }
  wps.push(pB);
  return pathAlongRails(graph, wps, {
    steinerStepKm: 0.06,
    snapRadii: [0.15, 0.3, 0.6, 1, 2, 4, 8, 15, 30, 50],
  });
}

function fixRoute(path, maxRounds = 12, thresholdKm = 3) {
  if (path.length > 12_000) maxRounds = Math.min(maxRounds, 4);
  else if (path.length > 8_000) maxRounds = Math.min(maxRounds, 6);
  const before = maxSeg(path);
  for (let round = 0; round < maxRounds; round++) {
    let worst = 0;
    let wi = 0;
    for (let i = 0; i < path.length - 1; i++) {
      const d = haversineKm(path[i], path[i + 1]);
      if (d > worst) {
        worst = d;
        wi = i;
      }
    }
    if (worst < thresholdKm) break;
    const pA = path[wi];
    const pB = path[wi + 1];
    const graph = loadGraphForSegment(pA, pB);
    const fix = steinerLeg(graph, pA, pB);
    const fixMax = maxSeg(fix);
    if (fix.length < 2 || fixMax >= worst - 0.04) break;
    path = [...path.slice(0, wi + 1), ...fix.slice(1), ...path.slice(wi + 2)];
  }
  return { path, before, after: maxSeg(path) };
}

const all = JSON.parse(readFileSync(SNAPPED, "utf8"));
const onlyId = process.env.ROUTE_ID;
const routeAll = process.env.ROUTE_ALL === "1";
const targets = onlyId
  ? [onlyId]
  : routeAll
    ? Object.keys(all).filter((id) => {
        const p = all[id];
        return p?.length && maxSeg(p) >= 3;
      })
    : [];

if (!targets.length) {
  console.error("Set ROUTE_ID or ROUTE_ALL=1");
  process.exit(1);
}

for (const id of targets) {
  const p = all[id];
  if (!p?.length) continue;
  const { path, before, after } = fixRoute([...p]);
  if (after < before - 0.03) {
    all[id] = path;
    writeFileSync(SNAPPED, `${JSON.stringify(all, null, 2)}\n`);
    console.log(`${id}: ${before.toFixed(2)} → ${after.toFixed(2)} km (saved)`);
  } else {
    console.log(`${id}: skip (${before.toFixed(2)} km)`);
  }
}
console.log("Done");