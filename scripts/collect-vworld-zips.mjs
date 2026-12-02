#!/usr/bin/env node
/**
 * 브라우저로 받은 시도별 ZIP → data/raw/vworld-centerline/
 * - ~/Downloads 의 국가기본도_철도중심선_*.zip
 * - 인자로 준 파일/폴더 경로
 */
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
} from "node:fs";
import { homedir } from "node:os";
import { basename, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, "../data/raw/vworld-centerline");

const patterns = [
  /^국가기본도_철도중심선_.+\.zip$/i,
  /^.*철도중심선.*\.zip$/i,
];
const SHP_DIR_NAMES = /^N3L_A0171119$/i;

function isRailZip(name) {
  return patterns.some((re) => re.test(name));
}

function collectFromDir(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter(isRailZip)
    .map((f) => join(dir, f));
}

mkdirSync(OUT, { recursive: true });
const sources = [
  ...collectFromDir(join(homedir(), "Downloads")),
  ...process.argv.slice(2).flatMap((p) => {
    if (!existsSync(p)) {
      console.warn("Skip (missing):", p);
      return [];
    }
    try {
      return readdirSync(p)
        .filter(isRailZip)
        .map((f) => join(p, f));
    } catch {
      return isRailZip(basename(p)) ? [p] : [];
    }
  }),
];

const seen = new Set();
let copied = 0;
for (const src of sources) {
  const name = basename(src);
  if (seen.has(name)) continue;
  seen.add(name);
  const dest = join(OUT, name);
  if (existsSync(dest)) {
    console.log("Exists:", name);
    continue;
  }
  copyFileSync(src, dest);
  console.log("Copied →", name);
  copied++;
}

for (const d of [join(homedir(), "Downloads"), ...process.argv.slice(2)]) {
  if (!existsSync(d)) continue;
  let names;
  try {
    names = readdirSync(d);
  } catch {
    continue;
  }
  for (const name of names) {
    if (!SHP_DIR_NAMES.test(name)) continue;
    const src = join(d, name);
    const dest = join(OUT, name);
    if (existsSync(dest)) {
      console.log("Exists folder:", name);
      continue;
    }
    cpSync(src, dest, { recursive: true });
    console.log("Copied folder →", name);
    copied++;
  }
}

console.log(
  copied
    ? `${copied} item(s) in ${OUT} — run: npm run ingest:vworld-rails`
    : `ZIP/SHP 없음. 브라우저에서 시도별 SHP 받기:\n  open https://www.data.go.kr/data/3083072/fileData.do\n또는 Downloads/N3L_A0171119 폴더, 또는 .env.local + npm run vworld:fetch-api`,
);