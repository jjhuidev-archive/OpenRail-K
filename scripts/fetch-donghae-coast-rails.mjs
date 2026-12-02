#!/usr/bin/env node
/**
 * 동해안 신설 구간(36.45~37.15°N, 동경 129°대) OSM 철도 보강.
 * ※ 서해선(홍성~송산)은 충청 서해 — 이 스크립트와 무관. 서해는 fetch:osm-rails 충청/또는 fetch:osm-bbox.
 *
 * Overpass 공용 서버는 큰 타일에서 502·타임아웃이 잦음 → 기본 2×2 분할, 타일 단위 재시도:
 *   npm run fetch:donghae-coast-rails -- --tile=0
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, "../public/data/korea-rail-backdrop.geojson");

const MACRO_TILES = [
  [36.48, 129.32, 36.68, 129.52],
  [36.68, 129.3, 36.92, 129.52],
  [36.88, 129.28, 37.12, 129.48],
  [37.08, 128.95, 37.55, 129.22],
  [37.45, 128.88, 37.78, 129.12],
];

const ENDPOINTS = [
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://overpass-api.de/api/interpreter",
];

function subdivide([s, w, n, e], parts = 2) {
  const out = [];
  const dLat = (n - s) / parts;
  const dLng = (e - w) / parts;
  for (let i = 0; i < parts; i++) {
    for (let j = 0; j < parts; j++) {
      out.push([s + i * dLat, w + j * dLng, s + (i + 1) * dLat, w + (j + 1) * dLng]);
    }
  }
  return out;
}

function tileKey([s, w, n, e]) {
  return `${s.toFixed(3)}_${w.toFixed(3)}_${n.toFixed(3)}_${e.toFixed(3)}`;
}

function parseOnlyTile() {
  const arg = process.argv.find((a) => a.startsWith("--tile="));
  if (!arg) return null;
  const n = Number(arg.split("=")[1]);
  return Number.isInteger(n) ? n : null;
}

const parts = Number(process.env.DONGHAE_SUBDIV ?? 2);
const allTiles = MACRO_TILES.flatMap((t) => subdivide(t, parts));
const onlyIdx = parseOnlyTile();
const tiles =
  onlyIdx != null
    ? allTiles[onlyIdx]
      ? [allTiles[onlyIdx]]
      : (console.error(`--tile=0..${allTiles.length - 1}`), process.exit(1))
    : allTiles;

if (onlyIdx == null) {
  console.log(
    `Tiles: ${allTiles.length} (macro ${MACRO_TILES.length} × ${parts}²). 실패 타일만: npm run fetch:donghae-coast-rails -- --tile=N`,
  );
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

const existing = existsSync(OUT)
  ? JSON.parse(readFileSync(OUT, "utf8"))
  : { type: "FeatureCollection", features: [] };
const seen = new Set(existing.features.map((f) => f.properties?.osmId));
const doneTiles = new Set(existing.meta?.donghaeTilesDone ?? []);

let added = 0;

for (let ti = 0; ti < tiles.length; ti++) {
  const tile = tiles[ti];
  const key = tileKey(tile);
  const globalIdx = onlyIdx ?? allTiles.findIndex((t) => tileKey(t) === key);

  if (doneTiles.has(key) && onlyIdx == null) {
    console.log(`Skip tile ${globalIdx} (done)`);
    continue;
  }

  const [s, w, n, e] = tile;
  const q = `[out:json][timeout:180];
way["railway"="rail"](${s},${w},${n},${e});
out geom;`;

  let success = false;
  for (let attempt = 0; attempt < 5 && !success; attempt++) {
    const endpoint = ENDPOINTS[attempt % ENDPOINTS.length];
    try {
      console.log(`Tile #${globalIdx} [${s.toFixed(2)},${w.toFixed(2)}..${n.toFixed(2)},${e.toFixed(2)}] try ${attempt + 1}…`);
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": "openrail-k/0.1",
        },
        body: `data=${encodeURIComponent(q)}`,
        signal: AbortSignal.timeout(300_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      let tileAdded = 0;
      for (const el of data.elements ?? []) {
        if (el.type !== "way" || !el.geometry || seen.has(el.id)) continue;
        seen.add(el.id);
        if (el.geometry.length < 2) continue;
        existing.features.push({
          type: "Feature",
          properties: {
            osmId: el.id,
            region: "donghae-coast",
            name: el.tags?.name ?? "",
          },
          geometry: {
            type: "LineString",
            coordinates: el.geometry.map((g) => [g.lon, g.lat]),
          },
        });
        tileAdded++;
      }
      added += tileAdded;
      doneTiles.add(key);
      existing.meta = {
        ...(existing.meta ?? {}),
        donghaeTilesDone: [...doneTiles],
        updatedAt: new Date().toISOString(),
        featureCount: existing.features.length,
      };
      mkdirSync(dirname(OUT), { recursive: true });
      writeFileSync(OUT, JSON.stringify(existing));
      console.log(`  +${tileAdded} ways (total ${existing.features.length})`);
      success = true;
    } catch (err) {
      console.warn(" ", err.message ?? err);
      await sleep(8000 + attempt * 5000);
    }
  }
  if (!success) {
    console.error(`Tile #${globalIdx} FAILED — 나중에: npm run fetch:donghae-coast-rails -- --tile=${globalIdx}`);
  }
  await sleep(4000);
}

console.log(`Done: +${added} ways this run (total ${existing.features.length})`);