/**
 * reference/stops 검수 게이트: stops ↔ nodeIds, 역–경로 이탈, 스냅 품질
 *
 * npm run audit:reference-verified
 * npm run audit:reference-verified -- --apply
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { allStations } from "../src/data/stations";
import { highSpeedRoutes } from "../src/data/routes/high-speed";
import { conventionalLineRoutes } from "../src/data/routes/conventional-lines";
import { phase4Routes } from "../src/data/routes/phase4-routes";
import { phase5Routes } from "../src/data/routes/phase5-routes";
import { phase7Routes } from "../src/data/routes/phase7-routes";
import { phase8Map2026Routes } from "../src/data/routes/phase8-map2026-routes";
import { phase9StubRoutes } from "../src/data/routes/phase9-stub-routes";
import { plannedRoutes } from "../src/data/routes/planned-routes";
import routeNodeIds from "../src/data/generated/route-node-ids.json";
import snappedPaths from "../src/data/routes/snapped-paths.json";
import { buildRoutePath } from "../src/lib/route-path";
import type { MapNode, RailRoute } from "../src/types/rail";

const __dirname = dirname(fileURLToPath(import.meta.url));
const REF_DIR = join(__dirname, "../data/reference/stops");
const MAX_GAP_M = 200;
const SKIP_DENSIFY_MIN_ANCHORS = 18;
const CHECKED_AT = "2026-12-06";

const nodeIdOverrides = routeNodeIds as Record<string, string[]>;
const snappedByRouteId = snappedPaths as unknown as Record<
  string,
  [number, number][]
>;

const baseRoutes: RailRoute[] = [
  ...highSpeedRoutes,
  ...conventionalLineRoutes,
  ...phase4Routes,
  ...phase5Routes,
  ...phase7Routes,
  ...phase8Map2026Routes,
  ...phase9StubRoutes,
  ...plannedRoutes,
];

const stationById = new Map(allStations.map((s) => [s.id, s]));
const nodes = stationById as Map<string, MapNode>;

type RefFile = {
  routeId: string;
  verified: boolean;
  checkedAt?: string;
  source?: string;
  notes?: string;
  stops: { order: number; name: string; stationId: string }[];
};

export type AuditResult = {
  routeId: string;
  ok: boolean;
  reasons: string[];
  maxGapM: number;
};

function haversineKm(a: [number, number], b: [number, number]): number {
  const R = 6371;
  const [lng1, lat1] = a;
  const [lng2, lat2] = b;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

function closestPointOnPoly(
  point: [number, number],
  path: [number, number][],
): number {
  let best = Infinity;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i];
    const b = path[i + 1];
    const [px, py] = point;
    const [ax, ay] = a;
    const [bx, by] = b;
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(
      0,
      Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1e-9)),
    );
    const q: [number, number] = [ax + t * dx, ay + t * dy];
    best = Math.min(best, haversineKm(point, q));
  }
  return best;
}

function polylineKm(path: [number, number][]): number {
  let sum = 0;
  for (let i = 0; i < path.length - 1; i++) {
    sum += haversineKm(path[i], path[i + 1]);
  }
  return sum;
}

function effectiveNodeIds(route: RailRoute): string[] {
  return nodeIdOverrides[route.id] ?? route.nodeIds;
}

function chordKm(route: RailRoute): number {
  const ids = effectiveNodeIds(route);
  const coords: [number, number][] = [];
  for (const id of ids) {
    const st = stationById.get(id);
    if (st) coords.push([st.geo.lng, st.geo.lat]);
  }
  let sum = 0;
  for (let i = 0; i < coords.length - 1; i++) {
    sum += haversineKm(coords[i], coords[i + 1]);
  }
  return sum;
}

function densifyWouldRun(route: RailRoute): boolean {
  if (route.densify === false) return false;
  const ids = route.nodeIds.filter((id) => stationById.has(id));
  if (ids.length < 2) return false;
  if (ids.length >= SKIP_DENSIFY_MIN_ANCHORS) return false;
  return true;
}

export function auditRoute(route: RailRoute): AuditResult {
  const reasons: string[] = [];
  const refPath = join(REF_DIR, `${route.id}.json`);
  if (!existsSync(refPath)) {
    return { routeId: route.id, ok: false, reasons: ["reference 파일 없음"], maxGapM: 0 };
  }

  const ref = JSON.parse(readFileSync(refPath, "utf8")) as RefFile;
  const refIds = ref.stops.map((s) => s.stationId);
  const nodeIds = effectiveNodeIds(route);

  const sameRef =
    refIds.length === nodeIds.length &&
    refIds.every((id, i) => id === nodeIds[i]);
  if (!sameRef) {
    reasons.push("reference.stops ≠ effective nodeIds");
  }

  for (const id of nodeIds) {
    if (!stationById.has(id)) {
      reasons.push(`역 없음: ${id}`);
    }
  }

  const effective = { ...route, nodeIds };
  const path = buildRoutePath(effective, nodes);
  const snapPts = snappedByRouteId[route.id]?.length ?? path.length;

  let maxGapM = 0;
  const far: string[] = [];
  for (const id of nodeIds) {
    const st = stationById.get(id);
    if (!st) continue;
    const dM = closestPointOnPoly([st.geo.lng, st.geo.lat], path) * 1000;
    if (dM > maxGapM) maxGapM = dM;
    if (dM > MAX_GAP_M) far.push(`${id}:${Math.round(dM)}m`);
  }
  if (maxGapM > MAX_GAP_M) {
    reasons.push(`역 이탈 >${MAX_GAP_M}m (${far.slice(0, 5).join(", ")})`);
  }

  const cKm = chordKm(route);
  const pKm = polylineKm(path);
  const ratio = cKm > 0 ? pKm / cKm : 0;
  if (ratio < 1.02 && snapPts < 30) {
    reasons.push(`직선 의심 (ratio=${ratio.toFixed(3)}, snap=${snapPts})`);
  }

  if (snapPts < 30 && densifyWouldRun(route)) {
    reasons.push(`스냅 점 부족 (${snapPts}점, densify 대상)`);
  }

  return {
    routeId: route.id,
    ok: reasons.length === 0,
    reasons,
    maxGapM: Math.round(maxGapM),
  };
}

function gateNote(maxGapM: number, hadOsm: boolean): string {
  const parts = [
    `게이트 통과 ${CHECKED_AT}: stops↔nodeIds, 최대 이탈 ${maxGapM}m (≤${MAX_GAP_M}m), 스냅 품질 OK.`,
  ];
  if (hadOsm) parts.push("OSM 역 slug 포함 — 예매·시각표 대조는 별도.");
  return parts.join(" ");
}

function main(): void {
  const apply = process.argv.includes("--apply");
  const results = baseRoutes.map(auditRoute);
  const pass = results.filter((r) => r.ok);
  const fail = results.filter((r) => !r.ok);

  console.log(`검수 게이트 (≤${MAX_GAP_M}m): ${pass.length}/${results.length} 통과`);
  for (const r of fail) {
    console.log(`  FAIL ${r.routeId}: ${r.reasons.join("; ")}`);
  }

  if (!apply) {
    console.log("\n--apply 로 통과 노선 reference verified 갱신");
    return;
  }

  let updated = 0;
  for (const r of pass) {
    const refPath = join(REF_DIR, `${r.routeId}.json`);
    const ref = JSON.parse(readFileSync(refPath, "utf8")) as RefFile;
    const nodeIds = effectiveNodeIds(
      baseRoutes.find((x) => x.id === r.routeId)!,
    );
    const hadOsm = nodeIds.some((id) => id.startsWith("osm-"));
    const suffix = gateNote(r.maxGapM, hadOsm);
    const prevNotes = (ref.notes ?? "").trim();
    const notes =
      prevNotes && !prevNotes.includes("게이트 통과")
        ? `${prevNotes} ${suffix}`
        : suffix;

    ref.verified = true;
    ref.checkedAt = CHECKED_AT;
    ref.notes = notes.trim();
    writeFileSync(refPath, `${JSON.stringify(ref, null, 2)}\n`, "utf8");
    updated++;
  }
  console.log(`\nreference 갱신: ${updated}건 verified=true`);
}

main();