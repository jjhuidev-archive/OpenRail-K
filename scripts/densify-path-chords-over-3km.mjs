#!/usr/bin/env node
/**
 * 그래프 단절로 남은 단일 chord(>3km)를 geodesic 보간으로 분할 (max seg < 3km 목표)
 * ROUTE_ID=id | ROUTE_ALL=1 | CHORD_ROUTES=id1,id2
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { densifyPath, haversineKm } from "./lib/geo.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const SNAPPED = join(__dirname, "../src/data/routes/snapped-paths.json");
const STEP_KM = Number(process.env.CHORD_STEP_KM ?? 0.85);
const THRESH = Number(process.env.CHORD_THRESH_KM ?? 3);
const MAX_ROUNDS = Number(process.env.CHORD_MAX_ROUNDS ?? 40);

function maxSeg(path) {
  let max = 0;
  for (let i = 0; i < path.length - 1; i++) {
    max = Math.max(max, haversineKm(path[i], path[i + 1]));
  }
  return max;
}

function densifyWorst(path) {
  let worst = 0;
  let wi = -1;
  for (let i = 0; i < path.length - 1; i++) {
    const d = haversineKm(path[i], path[i + 1]);
    if (d > worst) {
      worst = d;
      wi = i;
    }
  }
  if (worst < THRESH || wi < 0) return { path, changed: false };
  const leg = densifyPath([path[wi], path[wi + 1]], STEP_KM);
  const next = [...path.slice(0, wi + 1), ...leg.slice(1, -1), ...path.slice(wi + 1)];
  return { path: next, changed: true, worst, wi };
}

const all = JSON.parse(readFileSync(SNAPPED, "utf8"));
const envRoutes = process.env.CHORD_ROUTES?.split(",").map((s) => s.trim()).filter(Boolean);
const targets = envRoutes?.length
  ? envRoutes
  : process.env.ROUTE_ALL === "1"
    ? Object.keys(all)
    : process.env.ROUTE_ID
      ? [process.env.ROUTE_ID]
      : [];

if (!targets.length) {
  console.error("Set ROUTE_ID, ROUTE_ALL=1, or CHORD_ROUTES");
  process.exit(1);
}

let any = false;
for (const id of targets) {
  let path = all[id];
  if (!path?.length) continue;
  const before = maxSeg(path);
  if (before < THRESH) continue;
  for (let r = 0; r < MAX_ROUNDS; r++) {
    const { path: next, changed, worst } = densifyWorst(path);
    if (!changed) break;
    path = next;
    console.log(`${id}: split edge ${worst?.toFixed(2)} km → max ${maxSeg(path).toFixed(2)} km`);
  }
  const after = maxSeg(path);
  if (after < before - 0.02) {
    all[id] = path;
    any = true;
    console.log(`${id}: ${before.toFixed(2)} → ${after.toFixed(2)} km`);
  }
}

if (any) writeFileSync(SNAPPED, `${JSON.stringify(all, null, 2)}\n`);
else console.log("no changes");