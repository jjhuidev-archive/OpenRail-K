#!/usr/bin/env node
/**
 * 정차역을 해당 노선 snapped path에 수직 투영해 궤적에 맞춤 (좌표 변경 없음)
 * npx tsx scripts/snap-project-station-on-path.mjs <routeId> <stationId>
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, "../src/data/routes/snapped-paths.json");

const [, , routeId, stationId] = process.argv;
if (!routeId || !stationId) {
  console.error(
    "Usage: npx tsx scripts/snap-project-station-on-path.mjs <route> <stationId>",
  );
  process.exit(1);
}

const { allStations } = await import("../src/data/stations/index.ts");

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

function maxSeg(path) {
  let max = 0;
  for (let i = 0; i < path.length - 1; i++) {
    max = Math.max(max, haversineKm(path[i], path[i + 1]));
  }
  return max;
}

function projectOnSegment(p, a, b) {
  const [px, py] = p;
  const [ax, ay] = a;
  const [bx, by] = b;
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const point = [ax + t * dx, ay + t * dy];
  return { point, distKm: haversineKm(p, point), t };
}

function bestProjection(p, polyline) {
  let best = { distKm: Infinity, point: p, seg: 0, t: 0 };
  for (let i = 0; i < polyline.length - 1; i++) {
    const r = projectOnSegment(p, polyline[i], polyline[i + 1]);
    if (r.distKm < best.distKm) best = { ...r, seg: i };
  }
  return best;
}

const st = allStations.find((s) => s.id === stationId);
if (!st) throw new Error(`Unknown ${stationId}`);
const p = [st.geo.lng, st.geo.lat];

const all = JSON.parse(readFileSync(OUT, "utf8"));
const path = all[routeId];
if (!path?.length) throw new Error(`No path ${routeId}`);

const beforeMax = maxSeg(path);
const beforeDist = bestProjection(p, path).distKm;
const proj = bestProjection(p, path);

if (proj.distKm < 0.001) {
  console.log(`${routeId} · ${stationId}: already on path (${(proj.distKm * 1000).toFixed(0)}m)`);
  process.exit(0);
}

const i = proj.seg;
/** 궤적이 정차역 좌표를 지나가도록 키점 삽입 (역 좌표는 변경하지 않음) */
const insert = p;
const next = [...path.slice(0, i + 1), insert, ...path.slice(i + 1)];

const afterMax = maxSeg(next);
if (afterMax > beforeMax + 0.02) {
  console.error(
    `Max segment worse ${beforeMax.toFixed(2)} → ${afterMax.toFixed(2)} km — abort`,
  );
  process.exit(2);
}

const afterDist = bestProjection(p, next).distKm;

all[routeId] = next;
writeFileSync(OUT, `${JSON.stringify(all, null, 2)}\n`);
console.log(
  `${routeId} · ${stationId}: path via station ${(beforeDist * 1000).toFixed(0)}m→${(afterDist * 1000).toFixed(0)}m off, max ${beforeMax.toFixed(2)}→${afterMax.toFixed(2)} km, +1 pt`,
);