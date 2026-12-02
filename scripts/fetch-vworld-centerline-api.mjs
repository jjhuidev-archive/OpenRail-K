#!/usr/bin/env node
/**
 * VWorld 2D Data API — 연속수치지형도 철도중심선(N3L_A0171119) bbox 수집
 * .env.local: VWORLD_API_KEY, VWORLD_DOMAIN (예: http://localhost:3000)
 * npm run vworld:fetch-api
 */
import { mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, "../public/data/korea-rail-centerline.geojson");
const LAYER = "N3L_A0171119";

function loadEnvFile() {
  for (const name of [".env.local", ".env"]) {
    const p = join(__dirname, "..", name);
    if (!existsSync(p)) continue;
    for (const line of readFileSync(p, "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
      if (!m || process.env[m[1]]) continue;
      process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, "").trim();
    }
  }
}

loadEnvFile();
const key = process.env.VWORLD_API_KEY;
const domain = process.env.VWORLD_DOMAIN ?? "http://localhost:3000";

if (!key) {
  console.error(
    "VWORLD_API_KEY 없음.\n1) https://www.vworld.kr/dev/v4dv_apiKeyReq_001.do 발급\n2) 프로젝트 루트 .env.local:\n   VWORLD_API_KEY=...\n   VWORLD_DOMAIN=http://localhost:3000",
  );
  process.exit(1);
}

/** [west, south, east, north] — 한국 */
const BOXES = [];
const step = 0.45;
for (let lat = 33; lat < 38.85; lat += step) {
  for (let lng = 126; lng < 129.6; lng += step) {
    BOXES.push([lng, lat, Math.min(lng + step, 130), Math.min(lat + step, 39)]);
  }
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

const features = [];
const seen = new Set();

for (let i = 0; i < BOXES.length; i++) {
  const [w, s, e, n] = BOXES[i];
  const geomFilter = `BOX(${w},${s},${e},${n})`;
  let page = 1;
  for (;;) {
    const url = new URL("https://api.vworld.kr/req/data");
    url.searchParams.set("service", "data");
    url.searchParams.set("request", "GetFeature");
    url.searchParams.set("data", LAYER);
    url.searchParams.set("key", key);
    url.searchParams.set("domain", domain);
    url.searchParams.set("format", "json");
    url.searchParams.set("geomFilter", geomFilter);
    url.searchParams.set("geometry", "true");
    url.searchParams.set("size", "1000");
    url.searchParams.set("page", String(page));

    const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    const data = await res.json();
    const status = data?.response?.status;
    if (status === "NOT_FOUND" || status === "ERROR") break;
    const list = data?.response?.result?.featureCollection?.features ?? [];
    if (!list.length) break;

    for (const f of list) {
      const id = f.id ?? JSON.stringify(f.geometry);
      if (seen.has(id)) continue;
      seen.add(id);
      const g = f.geometry;
      if (g?.type !== "LineString" && g?.type !== "MultiLineString") continue;
      features.push({
        type: "Feature",
        properties: { source: "vworld-api", layer: LAYER, ...(f.properties ?? {}) },
        geometry: g,
      });
    }

    if (list.length < 1000) break;
    page++;
    await sleep(400);
  }
  if ((i + 1) % 10 === 0) console.log(`box ${i + 1}/${BOXES.length}, features ${features.length}`);
  await sleep(350);
}

const collection = {
  type: "FeatureCollection",
  features,
  meta: {
    source: "vworld-api",
    layer: LAYER,
    updatedAt: new Date().toISOString(),
    featureCount: features.length,
  },
};

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(collection));
console.log(`Wrote ${features.length} features → ${OUT}`);