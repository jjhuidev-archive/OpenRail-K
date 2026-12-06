#!/usr/bin/env node
/**
 * 경전선 보성~고흥 지선 OSM 철도 (백드롭 공백 구간)
 * Overpass 불안정 → 2×2 타일·타일별 재시도:
 *   npm run fetch:honam-goheung-rails -- --tile=0
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, "../public/data/korea-rail-backdrop.geojson");

const MACRO = [34.58, 127.18, 34.76, 127.52];

const ENDPOINTS = [
  "https://lz4.overpass-api.de/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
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

const parts = Number(process.env.HONAM_GOHEUNG_SUBDIV ?? 2);
const allTiles = subdivide(MACRO, parts);
const onlyIdx = parseOnlyTile();
const tiles =
  onlyIdx != null
    ? allTiles[onlyIdx]
      ? [allTiles[onlyIdx]]
      : (console.error(`--tile=0..${allTiles.length - 1}`), process.exit(1))
    : allTiles;

if (onlyIdx == null) {
  console.log(
    `Tiles: ${allTiles.length}. 실패 타일: npm run fetch:honam-goheung-rails -- --tile=N`,
  );
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

const existing = existsSync(OUT)
  ? JSON.parse(readFileSync(OUT, "utf8"))
  : { type: "FeatureCollection", features: [] };
const seen = new Set(existing.features.map((f) => f.properties?.osmId));
const doneTiles = new Set(existing.meta?.honamGoheungTilesDone ?? []);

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
      console.log(
        `Tile #${globalIdx} [${s.toFixed(2)},${w.toFixed(2)}..${n.toFixed(2)},${e.toFixed(2)}] try ${attempt + 1}…`,
      );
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
      const text = await res.text();
      if (text.trimStart().startsWith("<")) {
        throw new Error(`Non-JSON (${text.slice(0, 80)}…)`);
      }
      const data = JSON.parse(text);
      let tileAdded = 0;
      for (const el of data.elements ?? []) {
        if (el.type !== "way" || !el.geometry || seen.has(el.id)) continue;
        seen.add(el.id);
        if (el.geometry.length < 2) continue;
        existing.features.push({
          type: "Feature",
          properties: {
            osmId: el.id,
            region: "honam-goheung-branch",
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
        honamGoheungTilesDone: [...doneTiles],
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
    console.error(
      `Tile #${globalIdx} FAILED — npm run fetch:honam-goheung-rails -- --tile=${globalIdx}`,
    );
  }
  await sleep(4000);
}

console.log(`Done: +${added} ways this run (total ${existing.features.length})`);