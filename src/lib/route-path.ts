import snappedPaths from "@/data/routes/snapped-paths.json";
import { railNetwork } from "@/data/network";
import { viaCatalog } from "@/data/via-catalog";
import type { MapNode, RailRoute } from "@/types/rail";

const snappedByRouteId = snappedPaths as unknown as Record<
  string,
  [number, number][]
>;

const EARTH_RADIUS_KM = 6371;

function toRad(deg: number) {
  return (deg * Math.PI) / 180;
}

export function haversineKm(a: [number, number], b: [number, number]) {
  const [lng1, lat1] = a;
  const [lng2, lat2] = b;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(s));
}

function interpolate(
  a: [number, number],
  b: [number, number],
  t: number,
): [number, number] {
  const [lng1, lat1] = a;
  const [lng2, lat2] = b;
  return [lng1 + (lng2 - lng1) * t, lat1 + (lat2 - lat1) * t];
}

export function polylineLengthKm(coords: [number, number][]): number {
  let sum = 0;
  for (let i = 0; i < coords.length - 1; i++) {
    sum += haversineKm(coords[i], coords[i + 1]);
  }
  return sum;
}

export function densifyPath(
  coords: [number, number][],
  stepKm = 14,
): [number, number][] {
  if (coords.length < 2) return coords;

  const out: [number, number][] = [];
  for (let i = 0; i < coords.length - 1; i++) {
    const start = coords[i];
    const end = coords[i + 1];
    out.push(start);
    const dist = haversineKm(start, end);
    const segments = Math.max(1, Math.floor(dist / stepKm));
    for (let s = 1; s < segments; s++) {
      out.push(interpolate(start, end, s / segments));
    }
  }
  out.push(coords[coords.length - 1]);
  return out;
}

function resolveCoord(
  id: string,
  nodes: Map<string, MapNode>,
): [number, number] | null {
  const station = nodes.get(id);
  if (station) return [station.geo.lng, station.geo.lat];
  const via = viaCatalog[id];
  if (via) return [via.geo.lng, via.geo.lat];
  return null;
}

export function buildRoutePath(
  route: RailRoute,
  nodes: Map<string, MapNode>,
): [number, number][] {
  const snapped = snappedByRouteId[route.id];
  if (snapped && snapped.length >= 2) return snapped;

  if (route.pathLngLats && route.pathLngLats.length >= 2) {
    return densifyPath(route.pathLngLats, 8);
  }

  const sequence = route.pathIds ?? route.nodeIds;
  const coords = sequence
    .map((id) => resolveCoord(id, nodes))
    .filter((c): c is [number, number] => c != null);

  if (coords.length < 2) return [];

  const stepKm =
    route.routeStatus === "under-construction" ? 3 : 12;
  return densifyPath(coords, stepKm);
}

function closestPointOnSegment(
  p: [number, number],
  a: [number, number],
  b: [number, number],
): { point: [number, number]; distKm: number; t: number } {
  const [px, py] = p;
  const [ax, ay] = a;
  const [bx, by] = b;
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const point: [number, number] = [ax + t * dx, ay + t * dy];
  return { point, distKm: haversineKm(p, point), t };
}

function closestPointOnPolyline(
  stationCoord: [number, number],
  polyline: [number, number][],
): { point: [number, number]; distKm: number } | null {
  if (polyline.length < 2) return null;

  let bestPoint: [number, number] = polyline[0];
  let bestDist = Infinity;

  for (let i = 0; i < polyline.length - 1; i++) {
    const { point, distKm } = closestPointOnSegment(
      stationCoord,
      polyline[i],
      polyline[i + 1],
    );
    if (distKm < bestDist) {
      bestDist = distKm;
      bestPoint = point;
    }
  }

  return { point: bestPoint, distKm: bestDist };
}

/** 노선에 미등록 OSM 역 — 이 거리 안의 선로에만 스냅 */
const MAX_ORPHAN_SNAP_KM = 1.25;

const routePathMemo = new WeakMap<RailRoute, [number, number][]>();
const stationLngLatCache = new Map<string, [number, number]>();
let allRoutePathsForSnap: [number, number][][] | null = null;

function displayRoutePath(
  route: RailRoute,
  nodes: Map<string, MapNode>,
): [number, number][] {
  const cached = routePathMemo.get(route);
  if (cached) return cached;
  const built = buildRoutePath(route, nodes);
  routePathMemo.set(route, built);
  return built;
}

function everyRoutePath(nodes: Map<string, MapNode>): [number, number][][] {
  if (!allRoutePathsForSnap) {
    allRoutePathsForSnap = railNetwork.routes.map((r) =>
      displayRoutePath(r, nodes),
    );
  }
  return allRoutePathsForSnap;
}

/** 지도에 그리는 노선 형상과 동일한 폴리라인 위 표시 좌표 */
export function stationDisplayLngLat(
  nodeId: string,
  nodes: Map<string, MapNode>,
): [number, number] | null {
  const hit = stationLngLatCache.get(nodeId);
  if (hit) return hit;

  const station = nodes.get(nodeId);
  if (!station) return null;

  const raw: [number, number] = [station.geo.lng, station.geo.lat];
  const owningRoutes = railNetwork.routes.filter((r) =>
    r.nodeIds.includes(nodeId),
  );

  let out: [number, number];

  if (owningRoutes.length > 0) {
    let bestPoint: [number, number] | null = null;
    let bestDist = Infinity;

    for (const route of owningRoutes) {
      const snap = closestPointOnPolyline(raw, displayRoutePath(route, nodes));
      if (!snap || snap.distKm >= bestDist) continue;
      bestDist = snap.distKm;
      bestPoint = snap.point;
    }

    out = bestPoint ?? raw;
  } else {
    let bestPoint: [number, number] | null = null;
    let bestDist = MAX_ORPHAN_SNAP_KM;

    for (const polyline of everyRoutePath(nodes)) {
      const snap = closestPointOnPolyline(raw, polyline);
      if (!snap || snap.distKm >= bestDist) continue;
      bestDist = snap.distKm;
      bestPoint = snap.point;
    }

    out = bestPoint ?? raw;
  }

  stationLngLatCache.set(nodeId, out);
  return out;
}