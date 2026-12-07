#!/usr/bin/env node
/**
 * 노선을 leg별 bbox 스냅 후 하나의 polyline으로 병합
 * node scripts/snap-merge-legs.mjs <routeId> '<pathIds leg1>|<leg2>|...' '<south,west,north,east>|...'
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const OUT = join(root, "src/data/routes/snapped-paths.json");

const routeId = process.argv[2];
const legsPaths = process.argv[3]?.split("|").map((s) => s.trim());
const legsBbox = process.argv[4]?.split("|").map((s) => s.trim());

if (!routeId || !legsPaths?.length || legsPaths.length !== legsBbox?.length) {
  console.error(
    "Usage: node scripts/snap-merge-legs.mjs <routeId> 'id1,id2|id3,id4' 's,w,n,e|s,w,n,e'",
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

const merged = [];

for (let i = 0; i < legsPaths.length; i++) {
  const pathIds = legsPaths[i];
  const bbox = legsBbox[i];
  console.log(`Leg ${i + 1}: ${pathIds} @ ${bbox}`);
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

  const snap = JSON.parse(readFileSync(OUT, "utf8"))[routeId];
  if (!snap?.length) {
    console.error(`No snap for leg ${i + 1}`);
    process.exit(1);
  }
  if (merged.length) {
    const last = merged[merged.length - 1];
    const first = snap[0];
    const gapKm = haversineKm(last, first);
    if (gapKm > 2) {
      console.error(
        `Leg ${i + 1} join gap ${gapKm.toFixed(2)} km (max 2) — aborting merge`,
      );
      process.exit(1);
    }
    if (gapKm < 0.05) snap.shift();
  }
  merged.push(...snap);
}

const prev = existsSync(OUT)
  ? JSON.parse(readFileSync(OUT, "utf8"))
  : {};
prev[routeId] = merged;
writeFileSync(OUT, `${JSON.stringify(prev, null, 2)}\n`);
console.log(`Merged ${merged.length} points → ${routeId}`);