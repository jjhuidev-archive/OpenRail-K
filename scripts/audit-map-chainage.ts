/**
 * map-chainage-km ↔ reference/stops stationId 정합 + 단조 증가
 * npm run audit:map-chainage
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const CHAINAGE_PATH = join(root, "data/reference/map-chainage-km.json");
const STOPS_DIR = join(root, "data/reference/stops");

const doc = JSON.parse(readFileSync(CHAINAGE_PATH, "utf8")) as {
  routes: Record<
    string,
    { byStationId: Record<string, number>; originStationId?: string }
  >;
};

let exitCode = 0;

for (const [routeId, chain] of Object.entries(doc.routes)) {
  const stopPath = join(STOPS_DIR, `${routeId}.json`);
  let ref: { stops: { stationId: string }[] };
  try {
    ref = JSON.parse(readFileSync(stopPath, "utf8"));
  } catch {
    console.error(`chainage route missing stops file: ${routeId}`);
    exitCode = 1;
    continue;
  }

  const refIds = new Set(ref.stops.map((s) => s.stationId));
  for (const sid of Object.keys(chain.byStationId)) {
    if (!refIds.has(sid)) {
      console.error(`unknown stationId in chainage: ${routeId} · ${sid}`);
      exitCode = 1;
    }
  }

  if (chain.originStationId && !refIds.has(chain.originStationId)) {
    console.error(`originStationId not in stops: ${routeId}`);
    exitCode = 1;
  }

  const originKm = chain.originStationId
    ? chain.byStationId[chain.originStationId]
    : undefined;
  if (
    chain.originStationId &&
    originKm !== undefined &&
    originKm !== 0 &&
    originKm !== Math.min(...Object.values(chain.byStationId))
  ) {
    console.warn(
      `warn: origin ${chain.originStationId} km=${originKm} (expected 0 or min) @ ${routeId}`,
    );
  }

  let prev: number | null = null;
  for (const stop of ref.stops) {
    const km = chain.byStationId[stop.stationId];
    if (km == null) continue;
    if (prev != null && km < prev - 0.05) {
      console.error(
        `non-monotonic km along stops: ${routeId} · ${stop.stationId} ${km} < ${prev}`,
      );
      exitCode = 1;
    }
    prev = km;
  }
}

const chainRouteIds = new Set(Object.keys(doc.routes));
const stopFiles = readdirSync(STOPS_DIR).filter((f) => f.endsWith(".json"));
const coverage = stopFiles.filter((f) =>
  chainRouteIds.has(f.replace(/\.json$/, "")),
).length;

console.log(
  `chainage routes ${chainRouteIds.size} · stops files ${stopFiles.length} · covered ${coverage}`,
);
if (exitCode === 0) console.log("OK: audit:map-chainage");
process.exit(exitCode);