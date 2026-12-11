#!/usr/bin/env tsx
/**
 * TAGO 전국 기차역 → data/reference/korail-tago-stations.json
 * npm run ingest:tago-stations  (DATA_GO_KR_SERVICE_KEY in .env.local)
 */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { allStations } from "../src/data/stations/index";
import { loadEnvFiles } from "./lib/load-env.mjs";
import {
  tagoBaseUrl,
  tagoItems,
  tagoTrainGet,
} from "./lib/tago-train-api.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, "../data/reference/korail-tago-stations.json");

function normName(s: string): string {
  return s
    .replace(/\(.*?\)/g, "")
    .replace(/\s/g, "")
    .replace(/역$/g, "")
    .toLowerCase();
}

const byNorm = new Map<string, string>();
for (const st of allStations) {
  const n = normName(st.name);
  if (!byNorm.has(n)) byNorm.set(n, st.id);
}

async function main() {
loadEnvFiles();
const key = process.env.DATA_GO_KR_SERVICE_KEY?.trim();
if (!key) {
  console.error("DATA_GO_KR_SERVICE_KEY 필요 (.env.local)");
  process.exit(1);
}

const base = tagoBaseUrl();
const cities = tagoItems(await tagoTrainGet(base, "GetCtyCodeList", key));
const stations: Array<{
  nodeId: string;
  name: string;
  cityCode: string;
  cityName?: string;
  stationId: string | null;
}> = [];

for (const c of cities) {
  const cityCode = String(c.citycode ?? c.cityCode ?? "");
  const cityName = String(c.cityname ?? c.cityName ?? "");
  if (!cityCode) continue;
  const chunk = tagoItems(
    await tagoTrainGet(base, "GetCtyAcctoTrainSttnList", key, {
      cityCode,
      numOfRows: 500,
    }),
  );
  for (const s of chunk) {
    const nodeId = String(s.nodeid ?? s.nodeId ?? "");
    const name = String(s.nodename ?? s.nodeName ?? "").trim();
    if (!nodeId || !name) continue;
    const stationId = byNorm.get(normName(name)) ?? null;
    stations.push({ nodeId, name, cityCode, cityName, stationId });
  }
}

stations.sort((a, b) => a.name.localeCompare(b.name, "ko"));

const doc = {
  source: "국토부 TAGO TrainInfo GetCtyAcctoTrainSttnList",
  fetchedAt: new Date().toISOString(),
  count: stations.length,
  mappedToOpenRail: stations.filter((s) => s.stationId).length,
  stations,
};

writeFileSync(OUT, `${JSON.stringify(doc, null, 2)}\n`);
console.log(
  `Wrote ${stations.length} stations (${doc.mappedToOpenRail} mapped) → ${OUT}`,
);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});