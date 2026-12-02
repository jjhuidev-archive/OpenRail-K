#!/usr/bin/env node
/**
 * VWorld 국가기본도 철도중심선 (로그인 세션 필요할 수 있음)
 * VWORLD_COOKIE="..." node scripts/download-vworld-centerline.mjs
 * 성공 시 data/raw/vworld-centerline/*.zip
 */
import { mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, "../data/raw/vworld-centerline");
const DS = "20250122DS00010";

/** gimi9 / vworld 메타 기준 fileNo (시도별 SHP) */
const ZIPS = [
  { fileNo: 3, name: "서울" },
  { fileNo: 4, name: "경기" },
  { fileNo: 5, name: "인천" },
  { fileNo: 6, name: "강원" },
  { fileNo: 7, name: "충북" },
  { fileNo: 8, name: "충남" },
  { fileNo: 9, name: "세종" },
  { fileNo: 10, name: "대전" },
  { fileNo: 11, name: "전북" },
  { fileNo: 12, name: "전남광주" },
  { fileNo: 13, name: "경북" },
  { fileNo: 14, name: "경남" },
  { fileNo: 15, name: "대구" },
  { fileNo: 16, name: "울산" },
  { fileNo: 17, name: "부산" },
  { fileNo: 18, name: "제주" },
];

function isZipBuffer(buf) {
  return buf.length > 4 && buf[0] === 0x50 && buf[1] === 0x4b;
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

mkdirSync(OUT, { recursive: true });
const cookie = process.env.VWORLD_COOKIE ?? "";

let ok = 0;
for (const { fileNo, name } of ZIPS) {
  const outName = `국가기본도_철도중심선_${name}.zip`;
  const outPath = join(OUT, outName);
  if (existsSync(outPath) && readFileSync(outPath).length > 1000) {
    console.log("Skip", outName);
    ok++;
    continue;
  }
  const url = `https://www.vworld.kr/dtmk/downloadResourceFile.do?ds_id=${DS}&fileNo=${fileNo}`;
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 openrail-k/0.1",
        ...(cookie ? { Cookie: cookie } : {}),
      },
      redirect: "follow",
      signal: AbortSignal.timeout(120_000),
    });
    const buf = Buffer.from(await res.arrayBuffer());
    if (!isZipBuffer(buf)) {
      console.warn(`${name}: not a zip (${buf.length} bytes) — 브라우저 로그인 후 수동 다운로드 권장`);
      continue;
    }
    writeFileSync(outPath, buf);
    console.log(`OK ${outName} (${buf.length} bytes)`);
    ok++;
  } catch (e) {
    console.warn(name, e.message ?? e);
  }
  await sleep(2000);
}

console.log(
  ok === ZIPS.length
    ? `Done ${ok}/${ZIPS.length} → npm run ingest:vworld-rails`
    : `Partial ${ok}/${ZIPS.length}. 브라우저:\n  https://www.vworld.kr/dtmk/dtmk_ntads_s002.do?svcCde=MK&dsId=${DS}\n  → 다운로드 후 npm run vworld:collect`,
);