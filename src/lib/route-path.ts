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

export function closestPointOnSegment(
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

type PolylineProjection = {
  point: [number, number];
  distAlongKm: number;
};

function projectOntoPolyline(
  polyline: [number, number][],
  p: [number, number],
): PolylineProjection {
  let cumulative = 0;
  let best: PolylineProjection = { point: polyline[0], distAlongKm: 0 };
  let bestDist = Infinity;

  for (let i = 0; i < polyline.length - 1; i++) {
    const seg = closestPointOnSegment(p, polyline[i], polyline[i + 1]);
    const segLen = haversineKm(polyline[i], polyline[i + 1]);
    const along = cumulative + seg.t * segLen;
    if (seg.distKm < bestDist) {
      bestDist = seg.distKm;
      best = { point: seg.point, distAlongKm: along };
    }
    cumulative += segLen;
  }

  return best;
}

function innerPolylineVertices(
  polyline: [number, number][],
  loKm: number,
  hiKm: number,
): [number, number][] {
  const out: [number, number][] = [];
  let cumulative = 0;
  for (let i = 0; i < polyline.length - 1; i++) {
    const segLen = haversineKm(polyline[i], polyline[i + 1]);
    const next = cumulative + segLen;
    if (next > loKm + 1e-6 && next < hiKm - 1e-6) {
      out.push(polyline[i + 1]);
    }
    cumulative = next;
  }
  return out;
}

/** 폴리라인 위 두 지점 사이 구간 — `start`에서 `end` 방향으로만 진행 */
export function slicePolylineBetween(
  polyline: [number, number][],
  start: [number, number],
  end: [number, number],
): [number, number][] {
  if (polyline.length < 2) return [start, end];

  const a = projectOntoPolyline(polyline, start);
  const b = projectOntoPolyline(polyline, end);
  if (Math.abs(a.distAlongKm - b.distAlongKm) < 0.001) {
    return uniqueAdjacentCoords([a.point, b.point]);
  }

  const lo = Math.min(a.distAlongKm, b.distAlongKm);
  const hi = Math.max(a.distAlongKm, b.distAlongKm);
  const inner = innerPolylineVertices(polyline, lo, hi);

  if (a.distAlongKm <= b.distAlongKm) {
    return uniqueAdjacentCoords([a.point, ...inner, b.point]);
  }

  return uniqueAdjacentCoords([a.point, ...[...inner].reverse(), b.point]);
}

/** 스냅 폴리라인이 자기교차할 때 역 순서로 짧은 구간만 추출 */
const MAX_LEG_DETOUR_RATIO = 2.35;
const MAX_LEG_DETOUR_EXTRA_KM = 20;

export function sliceRouteLeg(
  route: RailRoute,
  fromId: string,
  toId: string,
  nodes: Map<string, MapNode>,
): [number, number][] {
  const from = stationDisplayLngLat(fromId, nodes);
  const to = stationDisplayLngLat(toId, nodes);
  if (!from || !to) return [];

  const i = route.nodeIds.indexOf(fromId);
  const j = route.nodeIds.indexOf(toId);
  if (i === -1 || j === -1) {
    const poly = buildRoutePath(route, nodes);
    return saneSlice(poly, from, to);
  }

  const ids =
    i <= j
      ? route.nodeIds.slice(i, j + 1)
      : [...route.nodeIds.slice(j, i + 1)].reverse();
  const poly = buildRoutePath(route, nodes);
  if (poly.length < 2 || ids.length < 2) return [from, to];

  const out: [number, number][] = [];
  const joinGapKm = 0.35;

  for (let k = 0; k < ids.length - 1; k++) {
    const a = stationDisplayLngLat(ids[k], nodes);
    const b = stationDisplayLngLat(ids[k + 1], nodes);
    if (!a || !b) continue;
    let seg = saneSlice(poly, a, b);
    if (out.length) {
      const tail = out[out.length - 1];
      const head = seg[0];
      if (haversineKm(tail, head) > joinGapKm) {
        out.push(head);
      } else if (seg.length > 1) {
        seg = seg.slice(1);
      }
    }
    out.push(...seg);
  }

  return out.length >= 2 ? out : [from, to];
}

function saneSlice(
  poly: [number, number][],
  from: [number, number],
  to: [number, number],
): [number, number][] {
  if (poly.length < 2) return [from, to];
  let seg = slicePolylineBetween(poly, from, to);
  const chord = haversineKm(from, to);
  if (seg.length >= 2) {
    const along = polylineLengthKm(seg);
    if (
      along >
      Math.max(chord * MAX_LEG_DETOUR_RATIO, chord + MAX_LEG_DETOUR_EXTRA_KM)
    ) {
      seg = chord < 0.02 ? [] : [from, to];
    }
  }
  if (seg.length < 2) return [from, to];
  return seg;
}

function uniqueAdjacentCoords(coords: [number, number][]): [number, number][] {
  const out: [number, number][] = [];
  for (const c of coords) {
    const prev = out[out.length - 1];
    if (
      prev &&
      Math.abs(prev[0] - c[0]) < 1e-7 &&
      Math.abs(prev[1] - c[1]) < 1e-7
    ) {
      continue;
    }
    out.push(c);
  }
  if (out.length < 2) return coords.length >= 2 ? coords : out;
  return out;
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