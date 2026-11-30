#!/usr/bin/env node
/** 정적 백드롭 플레이스홀더 — fetch:osm-rails 성공 전 빈 파일 방지용 */
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = join(
  dirname(fileURLToPath(import.meta.url)),
  "../public/data/korea-rail-backdrop.geojson",
);

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(
  OUT,
  JSON.stringify({
    type: "FeatureCollection",
    features: [],
    meta: {
      note: "Empty: run npm run fetch:osm-rails or use in-app network backdrop",
    },
  }),
);

console.log("Placeholder backdrop →", OUT);