#!/usr/bin/env node
/**
 * 앵커 역 두 개 사이 구간만 재스냅해 끼워 넣기
 * npx tsx scripts/snap-replace-middle.mjs <routeId> <fromId> <toId> '<pathIds>' '<s,w,n,e>'
 */
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const OUT = join(root, "src/data/routes/snapped-paths.json");

const [, , routeId, fromId, toId, pathIds, bbox] = process.argv;
if (!routeId || !fromId || !toId || !pathIds || !bbox) {
  console.error(
    "Usage: npx tsx scripts/snap-replace-middle.mjs <route> <from> <to> '<pathIds>' '<bbox>'",
  );
  process.exit(1);
}

const { allStations } = await import("../src/data/stations/index.ts");
function coord(id) {
  const s = allStations.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown ${id}`);
  return [s.geo.lng, s.geo.lat];
}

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

function nearestIdx(path, c) {
  let best = Infinity;
  let idx = 0;
  for (let i = 0; i < path.length; i++) {
    const d = haversineKm(path[i], c);
    if (d < best) {
      best = d;
      idx = i;
    }
  }
  return { idx, distKm: best };
}

const all = JSON.parse(readFileSync(OUT, "utf8"));
const base = all[routeId];
if (!base?.length) process.exit(1);
const beforeMax = maxSeg(base);

const a = nearestIdx(base, coord(fromId));
const b = nearestIdx(base, coord(toId));
if (a.distKm > 2 || b.distKm > 2) {
  console.error("Anchor too far from path");
  process.exit(1);
}
const [start, end] = a.idx <= b.idx ? [a.idx, b.idx] : [b.idx, a.idx];
console.log(`Replace ${routeId} [${start}..${end}] ${fromId}..${toId}`);

const r = spawnSync("npx", ["tsx", "scripts/snap-routes-to-rails.ts"], {
  cwd: root,
  stdio: "inherit",
  env: {
    ...process.env,
    SNAP_ROUTES: routeId,
    SNAP_PATH_IDS: pathIds,
    SNAP_BBOX: bbox,
    SNAP_STEINER_STEP_KM: process.env.SNAP_STEINER_STEP_KM ?? "0.8",
  },
});
if (r.status !== 0) process.exit(r.status ?? 1);

const mid = JSON.parse(readFileSync(OUT, "utf8"))[routeId];
const prefix = base.slice(0, start + 1);
const suffix = base.slice(end);
const g1 = haversineKm(prefix[prefix.length - 1], mid[0]);
const g2 = haversineKm(mid[mid.length - 1], suffix[0]);
if (g1 > 2 || g2 > 2) {
  all[routeId] = base;
  writeFileSync(OUT, `${JSON.stringify(all, null, 2)}\n`);
  console.error(`Join gaps ${g1.toFixed(2)} / ${g2.toFixed(2)} km — restored`);
  process.exit(1);
}
let m = mid;
if (g1 < 0.05) m = m.slice(1);
if (haversineKm(m[m.length - 1], suffix[0]) < 0.05 && suffix.length) {
  suffix.shift();
}
const merged = [...prefix, ...m, ...suffix];
const afterMax = maxSeg(merged);
if (afterMax > beforeMax + 0.05) {
  all[routeId] = base;
  writeFileSync(OUT, `${JSON.stringify(all, null, 2)}\n`);
  console.error(`Worse ${beforeMax.toFixed(2)} → ${afterMax.toFixed(2)} km`);
  process.exit(2);
}
all[routeId] = merged;
writeFileSync(OUT, `${JSON.stringify(all, null, 2)}\n`);
console.log(
  `OK ${routeId}: max ${beforeMax.toFixed(2)}→${afterMax.toFixed(2)} km, ${base.length}→${merged.length} pts`,
);