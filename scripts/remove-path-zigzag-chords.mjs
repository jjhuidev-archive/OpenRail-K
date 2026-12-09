#!/usr/bin/env node
/**
 * 작은 rejoin 루프를 만드는 긴 chord(>3km) 제거 — 경주·포항 인근 공통 아티팩트
 * ZIGZAG_ROUTES=all node scripts/remove-path-zigzag-chords.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { haversineKm } from "./lib/geo.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const SNAPPED = join(__dirname, "../src/data/routes/snapped-paths.json");

const ROUTES = process.env.ZIGZAG_ROUTES === "all"
  ? Object.keys(JSON.parse(readFileSync(SNAPPED, "utf8")))
  : [
      "conv-gyeongbuk",
      "conv-jungang-yeongju-andong",
      "conv-donghae-coast",
      "conv-yeongdong",
      "conv-yeongdong-full",
      "ktx-donghae",
    ];

function maxSeg(path) {
  let max = 0;
  for (let i = 0; i < path.length - 1; i++) {
    max = Math.max(max, haversineKm(path[i], path[i + 1]));
  }
  return max;
}

function removeZigzag(path) {
  let changed = true;
  let out = path;
  while (changed) {
    changed = false;
    for (let i = 0; i < out.length - 1; i++) {
      const d = haversineKm(out[i], out[i + 1]);
      if (d < 3) continue;
      const anchor = i > 0 ? i - 1 : i;
      let bestJ = -1;
      let bestJoin = Infinity;
      for (let j = i + 2; j < Math.min(i + 16, out.length); j++) {
        const join = haversineKm(out[i], out[j]);
        const back = haversineKm(out[anchor], out[j]);
        const fwd =
          j < out.length - 1 ? haversineKm(out[j], out[j + 1]) : 0;
        const tightRejoin = back < 0.45 && fwd < 0.25;
        const chordShortcut =
          join < d - 1.2 && join < 2.55 && fwd < 0.35;
        if (!tightRejoin && !chordShortcut) continue;
        if (join < bestJoin) {
          bestJoin = join;
          bestJ = j;
        }
      }
      if (bestJ > i + 1) {
        out = [...out.slice(0, i), ...out.slice(bestJ)];
        changed = true;
        break;
      }
    }
  }
  return out;
}

const all = JSON.parse(readFileSync(SNAPPED, "utf8"));
let n = 0;
for (const id of ROUTES) {
  const p = all[id];
  if (!p?.length) continue;
  const before = maxSeg(p);
  const fixed = removeZigzag(p);
  const after = maxSeg(fixed);
  if (fixed.length !== p.length || after < before - 0.02) {
    all[id] = fixed;
    n++;
    console.log(`${id}: ${p.length}→${fixed.length} pts, max ${before.toFixed(2)}→${after.toFixed(2)} km`);
  }
}
if (n) writeFileSync(SNAPPED, `${JSON.stringify(all, null, 2)}\n`);
else console.log("no zigzag removed");