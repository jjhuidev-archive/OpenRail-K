/**
 * 노선·정차·스냅 경로 진단 (빌드 실패 없음)
 * npm run report:gaps
 */
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { FeatureCollection, LineString } from "geojson";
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
const CENTERLINE = join(__dirname, "../public/data/korea-rail-centerline.geojson");
const OSM = join(__dirname, "../public/data/korea-rail-backdrop.geojson");

const nodeIdOverrides = routeNodeIds as Record<string, string[]>;
const snappedByRouteId = snappedPaths as unknown as Record<
  string,
  [number, number][]
>;

const SKIP_DENSIFY_MIN_ANCHORS = 18;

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

function polylineLengthKm(coords: [number, number][]): number {
  let sum = 0;
  for (let i = 0; i < coords.length - 1; i++) {
    sum += haversineKm(coords[i], coords[i + 1]);
  }
  return sum;
}

function chordSumKm(stopCoords: [number, number][]): number {
  let sum = 0;
  for (let i = 0; i < stopCoords.length - 1; i++) {
    sum += haversineKm(stopCoords[i], stopCoords[i + 1]);
  }
  return sum;
}

function closestPointOnSegment(
  p: [number, number],
  a: [number, number],
  b: [number, number],
): { distKm: number } {
  const [px, py] = p;
  const [ax, ay] = a;
  const [bx, by] = b;
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const point: [number, number] = [ax + t * dx, ay + t * dy];
  return { distKm: haversineKm(p, point) };
}

function closestPointOnPolyline(
  p: [number, number],
  polyline: [number, number][],
): number {
  if (polyline.length < 2) return Infinity;
  let best = Infinity;
  for (let i = 0; i < polyline.length - 1; i++) {
    const { distKm } = closestPointOnSegment(p, polyline[i], polyline[i + 1]);
    if (distKm < best) best = distKm;
  }
  return best;
}

function effectiveNodeIds(route: RailRoute): string[] {
  return nodeIdOverrides[route.id] ?? route.nodeIds;
}

function densifyWouldRun(route: RailRoute): boolean {
  if (route.densify === false) return false;
  const ids = route.nodeIds.filter((id) => stationById.has(id));
  if (ids.length < 2) return false;
  if (ids.length >= SKIP_DENSIFY_MIN_ANCHORS) return false;
  return true;
}

function loadRailFeatures(): FeatureCollection<LineString>["features"] {
  const paths = [CENTERLINE, OSM];
  const features: FeatureCollection<LineString>["features"] = [];
  for (const path of paths) {
    if (!existsSync(path)) continue;
    const raw = JSON.parse(readFileSync(path, "utf8")) as FeatureCollection;
    for (const f of raw.features ?? []) {
      const g = f.geometry;
      if (g?.type === "LineString" || g?.type === "MultiLineString") {
        features.push(f as FeatureCollection<LineString>["features"][number]);
      }
    }
  }
  return features;
}

type RailSegment = { a: [number, number]; b: [number, number] };

function buildRailSegments(
  features: FeatureCollection<LineString>["features"],
): RailSegment[] {
  const segs: RailSegment[] = [];
  for (const f of features) {
    const g = f.geometry;
    if (!g) continue;
    const lines =
      g.type === "LineString"
        ? [g.coordinates]
        : g.type === "MultiLineString"
          ? g.coordinates
          : [];
    for (const line of lines) {
      for (let i = 0; i < line.length - 1; i++) {
        segs.push({
          a: line[i] as [number, number],
          b: line[i + 1] as [number, number],
        });
      }
    }
  }
  return segs;
}

function minDistToRails(
  p: [number, number],
  segs: RailSegment[],
  latHint: number,
): number {
  const latRad = (latHint * Math.PI) / 180;
  const cellDeg = 0.02;
  const gx = Math.floor(p[0] / cellDeg);
  const gy = Math.floor(p[1] / cellDeg);
  let best = Infinity;
  for (const { a, b } of segs) {
    const minGx = Math.floor(Math.min(a[0], b[0]) / cellDeg) - 1;
    const maxGx = Math.floor(Math.max(a[0], b[0]) / cellDeg) + 1;
    const minGy = Math.floor(Math.min(a[1], b[1]) / cellDeg) - 1;
    const maxGy = Math.floor(Math.max(a[1], b[1]) / cellDeg) + 1;
    if (gx < minGx || gx > maxGx || gy < minGy || gy > maxGy) continue;
    const { distKm } = closestPointOnSegment(p, a, b);
    if (distKm < best) best = distKm;
  }
  if (best === Infinity) {
    for (const { a, b } of segs) {
      const { distKm } = closestPointOnSegment(p, a, b);
      if (distKm < best) best = distKm;
    }
  }
  void latRad;
  return best;
}

/** 대형 폴리라인은 균등 샘플 */
function samplePath(coords: [number, number][], maxSamples = 250): [number, number][] {
  if (coords.length <= maxSamples) return coords;
  const out: [number, number][] = [];
  const step = (coords.length - 1) / (maxSamples - 1);
  for (let i = 0; i < maxSamples; i++) {
    out.push(coords[Math.round(i * step)]);
  }
  return out;
}

const conventionalNodeIds = new Set<string>();
for (const r of [
  ...conventionalLineRoutes,
  ...phase4Routes,
  ...phase5Routes,
  ...phase7Routes,
  ...phase8Map2026Routes,
]) {
  for (const id of effectiveNodeIds(r)) {
    conventionalNodeIds.add(id);
  }
}

const railFeatures = loadRailFeatures();
const railSegs =
  railFeatures.length >= 10 ? buildRailSegments(railFeatures) : null;
const ON_RAIL_KM = 0.05;

type RouteDiag = {
  id: string;
  serviceTier: string;
  baseStops: number;
  effectiveStops: number;
  override: boolean;
  densifyEligible: boolean;
  snapPoints: number;
  lengthRatio: number | null;
  straightSuspect: boolean;
  lowSnap: boolean;
  farStops: { id: string; distM: number }[];
  osmIds: string[];
  extraConventionalStops: string[];
  onRail: string;
};

const diags: RouteDiag[] = [];

for (const route of baseRoutes) {
  const effective = effectiveNodeIds(route);
  const effectiveRoute: RailRoute = { ...route, nodeIds: effective };
  const path = buildRoutePath(effectiveRoute, nodes);
  const snapPts = snappedByRouteId[route.id]?.length ?? path.length;

  const stopCoords = effective
    .map((id) => stationById.get(id))
    .filter((s): s is MapNode => s != null)
    .map((s) => [s.geo.lng, s.geo.lat] as [number, number]);

  const chord = chordSumKm(stopCoords);
  const pathLen = polylineLengthKm(path);
  const lengthRatio = chord > 0 ? pathLen / chord : null;
  const straightSuspect =
    lengthRatio != null && lengthRatio < 1.02 && snapPts < 30;

  const baseSet = new Set(route.nodeIds);
  const osmIds = effective.filter((id) => id.startsWith("osm-"));
  const extraConventionalStops = effective.filter(
    (id) =>
      !baseSet.has(id) &&
      !id.startsWith("osm-") &&
      conventionalNodeIds.has(id) &&
      route.serviceTier === "high-speed",
  );

  const farStops: { id: string; distM: number }[] = [];
  if (path.length >= 2) {
    for (let i = 0; i < effective.length; i++) {
      const id = effective[i];
      const st = stationById.get(id);
      if (!st) continue;
      const p: [number, number] = [st.geo.lng, st.geo.lat];
      const dKm = closestPointOnPolyline(p, path);
      if (dKm > 0.05) {
        farStops.push({ id, distM: Math.round(dKm * 1000) });
      }
    }
  }

  let onRail = "선로 원본 없음";
  if (railSegs) {
    const samples = samplePath(path);
    let on = 0;
    for (const p of samples) {
      if (minDistToRails(p, railSegs, p[1]) <= ON_RAIL_KM) on++;
    }
    const pct = samples.length ? Math.round((on / samples.length) * 100) : 0;
    onRail = `${pct}% (샘플 ${samples.length}점, ≤50m)`;
  }

  diags.push({
    id: route.id,
    serviceTier: route.serviceTier,
    baseStops: route.nodeIds.length,
    effectiveStops: effective.length,
    override: Boolean(nodeIdOverrides[route.id]),
    densifyEligible: densifyWouldRun(route),
    snapPoints: snapPts,
    lengthRatio: lengthRatio != null ? Math.round(lengthRatio * 1000) / 1000 : null,
    straightSuspect,
    lowSnap: snapPts < 30,
    farStops,
    osmIds,
    extraConventionalStops,
    onRail,
  });
}

console.log("=== OpenRail-K gap report ===\n");
console.log(
  `routes ${diags.length} · rail features ${railFeatures.length}` +
    (railSegs ? "" : " (스냅·선로 정합 항목은 원본 부족으로 생략)"),
);

console.log("\n--- 고속열차: osm-*·일반선 역 혼입 ---");
for (const d of diags.filter((x) => x.serviceTier === "high-speed")) {
  if (!d.osmIds.length && !d.extraConventionalStops.length) continue;
  console.log(`\n${d.id}`);
  console.log(
    `  정차: base ${d.baseStops} → effective ${d.effectiveStops} · override ${d.override} · densify 후보 ${d.densifyEligible}`,
  );
  if (d.osmIds.length) {
    console.log(`  osm-* (${d.osmIds.length}): ${d.osmIds.join(", ")}`);
  }
  if (d.extraConventionalStops.length) {
    console.log(
      `  일반선 역(베이스 외) (${d.extraConventionalStops.length}): ${d.extraConventionalStops.join(", ")}`,
    );
  }
}

const straightIds = new Set([
  "conv-seohae-hongseong",
  "planned-gangneung-jejin",
]);

console.log("\n--- 직선 의심 (점<30 또는 길이비<1.02) ---");
for (const d of diags) {
  if (!d.lowSnap && !(d.lengthRatio != null && d.lengthRatio < 1.02)) continue;
  const mark = straightIds.has(d.id) ? " ★" : "";
  console.log(
    `${d.id}${mark}: snap ${d.snapPoints}점 · 길이비 ${d.lengthRatio ?? "—"} · ${d.onRail}`,
  );
}

console.log("\n--- 스냅 점 30개 미만 전체 ---");
for (const d of diags.filter((x) => x.lowSnap)) {
  console.log(`${d.id}: ${d.snapPoints}점`);
}

console.log("\n--- 정차역↔폴리라인 50m 초과 (상위) ---");
const far = diags
  .flatMap((d) => d.farStops.map((f) => ({ routeId: d.id, ...f })))
  .sort((a, b) => b.distM - a.distM);
for (const f of far.slice(0, 15)) {
  console.log(`${f.routeId} · ${f.id}: ${f.distM}m`);
}
if (!far.length) console.log("(없음)");

const linesPath = join(__dirname, "../data/reference/lines.json");
if (existsSync(linesPath)) {
  const launch = JSON.parse(readFileSync(linesPath, "utf8")) as {
    launchVersion: string;
    lines: {
      routeId: string;
      korailLineName?: string;
      minStopCoverageRatio: number;
    }[];
  };
  const refDir = join(__dirname, "../data/reference/stops");
  console.log(`\n--- lines.json 런칭 커버리지 (${launch.launchVersion}) ---`);
  for (const line of launch.lines) {
    const refPath = join(refDir, `${line.routeId}.json`);
    const route = baseRoutes.find((r) => r.id === line.routeId);
    if (!route) {
      console.log(`${line.routeId}: route 없음`);
      continue;
    }
    if (!existsSync(refPath)) {
      console.log(`${line.routeId}: reference/stops 없음`);
      continue;
    }
    const ref = JSON.parse(readFileSync(refPath, "utf8")) as {
      verified?: boolean;
      stops: { stationId: string }[];
    };
    const refIds = ref.stops.map((s) => s.stationId);
    const onRoute = new Set(effectiveNodeIds(route));
    const hit = refIds.filter((id) => onRoute.has(id)).length;
    const ratio = refIds.length ? hit / refIds.length : 0;
    const ok = ratio >= line.minStopCoverageRatio;
    const mark = ok ? "✓" : "✗";
    console.log(
      `${mark} ${line.routeId} (${line.korailLineName ?? "—"}): ref ${hit}/${refIds.length} (${(ratio * 100).toFixed(0)}%, 기준 ${(line.minStopCoverageRatio * 100).toFixed(0)}%) · verified=${ref.verified === true}`,
    );
  }
}

console.log("\nreport:gaps done (exit 0)");