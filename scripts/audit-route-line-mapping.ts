/**
 * route-official-line-map ↔ 실제 routeId 목록 정합
 * npm run audit:route-line-mapping
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { allRoutes } from "../src/data/routes";

const root = join(import.meta.dirname, "..");
const TABLE_PATH = join(root, "data/reference/korail-map-line-table-2026.json");
const MAP_PATH = join(root, "data/reference/route-official-line-map.json");

const tableDoc = JSON.parse(readFileSync(TABLE_PATH, "utf8")) as {
  lines: { key: string }[];
  summary: { totalLineCount: number };
};
const mapDoc = JSON.parse(readFileSync(MAP_PATH, "utf8")) as {
  routes: Record<string, { lineKeys: string[] }>;
};

const validKeys = new Set(tableDoc.lines.map((l) => l.key));
const routeIds = new Set(allRoutes.map((r) => r.id));
const mappedIds = new Set(Object.keys(mapDoc.routes));

let exitCode = 0;

const missingRoutes = [...routeIds].filter((id) => !mappedIds.has(id));
const orphanMaps = [...mappedIds].filter((id) => !routeIds.has(id));

if (missingRoutes.length) {
  exitCode = 1;
  console.error("매핑 누락 routeId:", missingRoutes.join(", "));
}
if (orphanMaps.length) {
  exitCode = 1;
  console.error("고아 매핑( route 없음):", orphanMaps.join(", "));
}

for (const [routeId, entry] of Object.entries(mapDoc.routes)) {
  for (const key of entry.lineKeys) {
    if (!validKeys.has(key)) {
      exitCode = 1;
      console.error(`잘못된 lineKey ${key} @ ${routeId}`);
    }
  }
}

const trunkRows = tableDoc.lines.filter((l) => l.key !== "branch-other");
const coveredKeys = new Set<string>();
for (const entry of Object.values(mapDoc.routes)) {
  for (const k of entry.lineKeys) coveredKeys.add(k);
}
const uncoveredTrunk = trunkRows
  .map((l) => l.key)
  .filter((k) => !coveredKeys.has(k) && k !== "seohae-daegok-neunggok-overlap");

console.log(
  `routes ${routeIds.size} · mapped ${mappedIds.size} · 표 간선 행 ${trunkRows.length}`,
);
if (uncoveredTrunk.length) {
  console.log(
    "표 행 중 OpenRail 미참조(정상 가능 — 중복·고속만):",
    uncoveredTrunk.join(", "),
  );
}
console.log(`정본 표 총 노선 수: ${tableDoc.summary.totalLineCount} (기타 81지선 포함)`);

if (exitCode === 0) {
  console.log("OK: audit:route-line-mapping");
}
process.exit(exitCode);