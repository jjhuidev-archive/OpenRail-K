#!/usr/bin/env node
/**
 * 지도 직선 구간(>8km) 우선 노선 — bbox 분할 재스냅
 * npm run resnap:path-quality
 */
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

const JOBS = [
  { id: "conv-gyeongwon-north", bbox: "37.45,126.95,38.02,127.20" },
  // conv-gwangyang · srt-honam → npm run snap:merge-legs (3-leg / 2-leg)
  { id: "conv-honam-west", bbox: "35.50,126.60,35.95,126.95" },
  { id: "ktx-honam", bbox: "34.85,126.65,37.35,127.35" },
  { id: "conv-yeongdong-full", bbox: "35.65,128.40,37.55,129.25" },
  { id: "conv-yeongdong", bbox: "35.65,128.40,37.55,129.25" },
  { id: "ktx-donghae", bbox: "35.65,128.40,37.55,129.25" },
  { id: "ktx-gyeongbu", bbox: "35.25,126.75,37.65,129.25" },
  { id: "srt-gyeongbu", bbox: "35.25,126.75,37.65,129.25" },
  { id: "conv-gyeongui-jungang", bbox: "37.35,126.65,37.65,128.95" },
  { id: "conv-jungang", bbox: "37.35,127.00,37.65,128.95" },
  { id: "conv-jungang-full", bbox: "37.35,127.00,37.65,128.95" },
];

for (const { id, bbox } of JOBS) {
  console.log(`\n=== ${id} ===`);
  const r = spawnSync(
    "npx",
    ["tsx", "scripts/snap-routes-to-rails.ts"],
    {
      cwd: root,
      stdio: "inherit",
      env: {
        ...process.env,
        SNAP_ROUTES: id,
        SNAP_BBOX: bbox,
        SNAP_STEINER_STEP_KM: "1.0",
      },
    },
  );
  if (r.status !== 0) {
    console.error(`FAIL ${id}`);
    process.exit(r.status ?? 1);
  }
}
console.log("\nDone resnap batch.");