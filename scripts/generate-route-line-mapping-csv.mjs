#!/usr/bin/env node
/**
 * 52 routeId ↔ 코레일 2026.01.01 노선표 매핑 CSV
 * @see data/reference/korail-map-line-table-2026.json
 * @see data/reference/route-official-line-map.json
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(root, "data/reference/route-line-mapping.csv");
const TABLE_PATH = join(root, "data/reference/korail-map-line-table-2026.json");
const MAP_PATH = join(root, "data/reference/route-official-line-map.json");
const BRANCH_PATH = join(root, "data/reference/korail-map-branch-lines-2026.json");

const { conventionalLineRoutes } = await import(
  "../src/data/routes/conventional-lines.ts"
);
const { phase4Routes } = await import("../src/data/routes/phase4-routes.ts");
const { phase5Routes } = await import("../src/data/routes/phase5-routes.ts");
const { phase7Routes } = await import("../src/data/routes/phase7-routes.ts");
const { phase8Map2026Routes } = await import(
  "../src/data/routes/phase8-map2026-routes.ts"
);
const { phase9StubRoutes } = await import(
  "../src/data/routes/phase9-stub-routes.ts"
);
const { highSpeedRoutes } = await import("../src/data/routes/high-speed.ts");
const { plannedRoutes } = await import("../src/data/routes/planned-routes.ts");

/** @type {Record<string, string>} */
const OFFICIAL = {
  "conv-gyeongbu-main": "경부선 본선",
  "conv-gyeongwon-south": "경원선(용산)",
  "conv-gyeongwon-north": "경원선(청량리)",
  "conv-jungang-full": "중앙선",
  "conv-jungang": "중앙선 ITX 앵커",
  "conv-gyeongui-jungang": "경의·중앙 ITX",
  "conv-gyeongui-north": "경의선(문산)",
  "conv-gyeongchun": "경춘선",
  "conv-gyeonggang-yeoju": "경강선(판교~여주)",
  "conv-gyeonggang-wonju": "강릉선",
  "conv-donghae-coast": "동해선",
  "conv-yeongdong": "영동선",
  "conv-yeongdong-full": "영동선(동대구~강릉)",
  "conv-gyeongbuk": "경북선(김천~영주)",
  "conv-jungang-yeongju-andong": "중앙선 영주~안동",
  "conv-samcheok": "삼척선",
  "conv-jeongseon": "정선선",
  "conv-ganggyeong": "강경선",
  "conv-mangwoo": "망우선",
  "conv-honam": "호남선",
  "conv-jeolla": "전라선(전주~순천)",
  "conv-jungbu-naeryuk": "중부내륙선",
  "conv-janghang": "장항선",
  "ktx-gyeongbu": "경부고속선",
  "ktx-honam": "호남고속선",
  "ktx-jeolla": "전라고속",
  "ktx-gyeongjeon": "경전고속",
  "ktx-donghae": "동해고속",
  "srt-gyeongbu": "SRT 경부",
  "srt-honam": "SRT 호남",
  "planned-gangneung-jejin": "강릉~제진(건설)",
  "planned-nambu-inland": "남부내륙철도(공사)",
  "planned-chuncheon-sokcho": "춘천~속초(건설)",
};

const tableDoc = JSON.parse(readFileSync(TABLE_PATH, "utf8"));
const mapDoc = JSON.parse(readFileSync(MAP_PATH, "utf8"));
const branchDoc = JSON.parse(readFileSync(BRANCH_PATH, "utf8"));
/** @type {Map<string, string>} routeId → branch key */
const branchKeyByRoute = new Map();
for (const b of branchDoc.branches) {
  for (const rid of b.routeIds) {
    branchKeyByRoute.set(rid, b.key);
  }
}
/** @type {Map<string, object>} */
const lineByKey = new Map(tableDoc.lines.map((l) => [l.key, l]));

const routes = [
  ...highSpeedRoutes,
  ...conventionalLineRoutes,
  ...phase4Routes,
  ...phase5Routes,
  ...phase7Routes,
  ...phase8Map2026Routes,
  ...phase9StubRoutes,
  ...plannedRoutes,
];

const esc = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;

function formatLineKeys(lineKeys) {
  if (!lineKeys?.length) return "";
  return lineKeys
    .map((k) => {
      const row = lineByKey.get(k);
      if (!row) return k;
      const ord = row.tableOrder != null ? `#${row.tableOrder}` : "—";
      return `${ord}:${row.lineName}`;
    })
    .join("; ");
}

function formatTableOrders(lineKeys) {
  if (!lineKeys?.length) return "";
  return lineKeys
    .map((k) => lineByKey.get(k)?.tableOrder)
    .filter((n) => n != null)
    .join("|");
}

const headers = [
  "routeId",
  "displayName",
  "shortName",
  "officialLineLabel",
  "stopCount",
  "serviceTier",
  "mapRelation",
  "mapLineKeys",
  "mapTableOrders",
  "branchLineKey",
  "branchName",
  "mapNotes",
];

const rows = routes.map((r) => {
  const label = OFFICIAL[r.id] ?? r.name;
  const entry = mapDoc.routes[r.id];
  if (!entry) {
    console.warn(`warn: no route-official-line-map entry for ${r.id}`);
  }
  const lineKeys = entry?.lineKeys ?? [];
  return [
    r.id,
    esc(r.name),
    esc(r.shortName ?? ""),
    esc(label),
    r.nodeIds.length,
    r.serviceTier ?? "",
    entry?.relation ?? "",
    esc(formatLineKeys(lineKeys)),
    formatTableOrders(lineKeys),
    branchKeyByRoute.get(r.id) ?? "",
    esc(entry?.branchName ?? ""),
    esc(entry?.notes ?? ""),
  ].join(",");
});

writeFileSync(OUT, `${headers.join(",")}\n${rows.join("\n")}\n`);
console.log(`Wrote ${routes.length} rows → ${OUT}`);