#!/usr/bin/env node
/**
 * 기존 스냅 경로에서 anchor 역 근처로 자른 뒤, suffix leg 스냅을 이음
 * node scripts/snap-replace-suffix.mjs <routeId> <anchorStationId> '<suffix pathIds>' '<s,w,n,e>'
 */
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const OUT = join(root, "src/data/routes/snapped-paths.json");

const [, , routeId, anchorId, pathIds, bbox] = process.argv;
if (!routeId || !anchorId || !pathIds || !bbox) {
  console.error(
    "Usage: npx tsx scripts/snap-replace-suffix.mjs <routeId> <anchorId> '<pathIds>' '<s,w,n,e>'",
  );
  process.exit(1);
}

const { allStations } = await import("../src/data/stations/index.ts");
const station = allStations.find((s) => s.id === anchorId);
if (!station) {
  console.error(`Unknown anchor ${anchorId}`);
  process.exit(1);
}
const anchor = [station.geo.lng, station.geo.lat];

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

const all = JSON.parse(readFileSync(OUT, "utf8"));
const base = all[routeId];
if (!base?.length) {
  console.error(`No path for ${routeId}`);
  process.exit(1);
}
const beforeMax = maxSeg(base);

let cut = 0;
let bestD = Infinity;
for (let i = 0; i < base.length; i++) {
  const d = haversineKm(base[i], anchor);
  if (d < bestD) {
    bestD = d;
    cut = i;
  }
}
if (bestD > 3) {
  console.error(`Anchor ${anchorId} >3 km from route (${bestD.toFixed(2)} km)`);
  process.exit(1);
}
console.log(`Cut ${routeId} at idx ${cut} (${bestD.toFixed(2)} km from ${anchorId})`);

const r = spawnSync(
  "npx",
  ["tsx", "scripts/snap-routes-to-rails.ts"],
  {
    cwd: root,
    stdio: "inherit",
    env: {
      ...process.env,
      SNAP_ROUTES: routeId,
      SNAP_PATH_IDS: pathIds,
      SNAP_BBOX: bbox,
      SNAP_STEINER_STEP_KM: process.env.SNAP_STEINER_STEP_KM ?? "0.8",
    },
  },
);
if (r.status !== 0) process.exit(r.status ?? 1);

const suffix = JSON.parse(readFileSync(OUT, "utf8"))[routeId];
const prefix = base.slice(0, cut + 1);
const gap = haversineKm(prefix[prefix.length - 1], suffix[0]);
if (gap > 2) {
  console.error(`Suffix join gap ${gap.toFixed(2)} km`);
  process.exit(1);
}
const drop = gap < 0.05 ? 1 : 0;
const merged = [...prefix, ...suffix.slice(drop)];
const afterMax = maxSeg(merged);

if (afterMax > beforeMax + 0.05) {
  console.error(
    `Worse max ${beforeMax.toFixed(2)} → ${afterMax.toFixed(2)} km — not writing`,
  );
  all[routeId] = base;
  writeFileSync(OUT, `${JSON.stringify(all, null, 2)}\n`);
  process.exit(2);
}

all[routeId] = merged;
writeFileSync(OUT, `${JSON.stringify(all, null, 2)}\n`);
console.log(
  `Updated ${routeId}: ${base.length}→${merged.length} pts, max ${beforeMax.toFixed(2)}→${afterMax.toFixed(2)} km`,
);