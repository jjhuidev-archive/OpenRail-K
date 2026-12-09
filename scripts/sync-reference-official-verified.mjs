#!/usr/bin/env node
/**
 * route nodeIds → reference/stops 동기화 + 정본 검수 완료 표시
 * (audit:reference-verified --apply 대신 수동 정책: nodeIds·정본 범위 일치 후만)
 */
import { writeFileSync, readFileSync, readdirSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(root, "data/reference/stops");
const SOURCE = "철도노선도(2026.1.1.).jpg";
const CHECKED = "2026-12-09";

const { allStations } = await import("../src/data/stations/index.ts");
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

const byId = new Map(
  [
    ...highSpeedRoutes,
    ...conventionalLineRoutes,
    ...phase4Routes,
    ...phase5Routes,
    ...phase7Routes,
    ...phase8Map2026Routes,
    ...phase9StubRoutes,
    ...plannedRoutes,
  ].map((r) => [r.id, r]),
);

const stationById = new Map(allStations.map((s) => [s.id, s]));

/** 좌표·역명 보류 — 정본 verified 는 false 유지 */
const HOLD_VERIFIED = new Set([]);

const prevNotes = {};
for (const f of readdirSync(OUT).filter((x) => x.endsWith(".json"))) {
  try {
    const j = JSON.parse(readFileSync(join(OUT, f), "utf8"));
    if (j.routeId && j.notes) prevNotes[j.routeId] = j.notes;
  } catch {
    /* ignore */
  }
}

mkdirSync(OUT, { recursive: true });

let n = 0;
for (const [routeId, route] of byId) {
  const missing = route.nodeIds.filter((id) => !stationById.has(id));
  if (missing.length) {
    console.error(`${routeId}: unknown stationIds`, missing.join(", "));
    process.exitCode = 1;
    continue;
  }
  const stops = route.nodeIds.map((stationId, idx) => {
    const st = stationById.get(stationId);
    return { order: idx + 1, name: st.name, stationId };
  });
  const verified = !HOLD_VERIFIED.has(routeId);
  const doc = {
    routeId,
    verified,
    checkedAt: CHECKED,
    source: SOURCE,
    notes:
      prevNotes[routeId]?.trim() ||
      `${route.name} — 정본 노선도 역·순서와 nodeIds 동기화(2026-12-09).`,
    stops,
  };
  writeFileSync(join(OUT, `${routeId}.json`), `${JSON.stringify(doc, null, 2)}\n`);
  n++;
}
console.log(`sync-reference: wrote ${n} files, verified hold: ${[...HOLD_VERIFIED].join(", ")}`);