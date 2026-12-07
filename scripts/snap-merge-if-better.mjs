#!/usr/bin/env node
/**
 * snap-merge-legs 실행 후 max 구간이 개선될 때만 유지 (악화 시 롤백)
 * Usage: node scripts/snap-merge-if-better.mjs <routeId> '<legs>' '<bboxes>'
 */
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const OUT = join(root, "src/data/routes/snapped-paths.json");
const [, , routeId, legs, bboxes] = process.argv;

if (!routeId || !legs || !bboxes) {
  console.error(
    "Usage: node scripts/snap-merge-if-better.mjs <routeId> '<legs>' '<bboxes>'",
  );
  process.exit(1);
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

const all = JSON.parse(readFileSync(OUT, "utf8"));
const before = all[routeId];
if (!before?.length) {
  console.error(`No existing path for ${routeId}`);
  process.exit(1);
}
const beforeMax = maxSeg(before);

const r = spawnSync(
  "node",
  ["scripts/snap-merge-legs.mjs", routeId, legs, bboxes],
  { cwd: root, stdio: "inherit", env: process.env },
);
if (r.status !== 0) {
  all[routeId] = before;
  writeFileSync(OUT, `${JSON.stringify(all, null, 2)}\n`);
  console.log(`Restored ${routeId} after failed merge (exit ${r.status})`);
  process.exit(r.status ?? 1);
}

const after = JSON.parse(readFileSync(OUT, "utf8"))[routeId];
const afterMax = maxSeg(after);
const eps = 0.05;
const minPts = Math.max(80, Math.floor(before.length * 0.5));

if (after.length < minPts) {
  all[routeId] = before;
  writeFileSync(OUT, `${JSON.stringify(all, null, 2)}\n`);
  console.log(
    `Rolled back ${routeId}: too few points ${after.length} < ${minPts}`,
  );
  process.exit(2);
}

if (afterMax > beforeMax + eps) {
  all[routeId] = before;
  writeFileSync(OUT, `${JSON.stringify(all, null, 2)}\n`);
  console.log(
    `Rolled back ${routeId}: ${beforeMax.toFixed(2)} km → tried ${afterMax.toFixed(2)} km`,
  );
  process.exit(2);
}

console.log(
  `Kept ${routeId}: max ${beforeMax.toFixed(2)} → ${afterMax.toFixed(2)} km`,
);