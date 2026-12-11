import { nodeMap, railNetwork } from "@/data/network";
import { findRouteById } from "@/lib/route-focus";
import type { RailRoute } from "@/types/rail";
import type { RouteCollectionFilter } from "@/lib/geojson";
import { routeVisibleInFilter } from "@/lib/geojson";
import {
  haversineKm,
  sliceRouteLeg,
  stationDisplayLngLat,
} from "@/lib/route-path";

export type JourneyLeg = {
  routeId: string;
  fromId: string;
  toId: string;
};

export type StationJourneyPlan = {
  stationIds: string[];
  legs: JourneyLeg[];
  routeIds: string[];
};

type GraphEdge = {
  to: string;
  routeId: string;
  weight: number;
};

let graphCacheKey = "";
let graphCache: Map<string, GraphEdge[]> | null = null;

function graphCacheFingerprint(filter: RouteCollectionFilter): string {
  return [
    filter.includeKorailHighSpeed ?? true,
    filter.includeSr ?? true,
    filter.includeConventional ?? true,
    filter.includeConstruction ?? true,
  ]
    .map((v) => (v ? "1" : "0"))
    .join("");
}

function stationGraph(filter: RouteCollectionFilter = {}) {
  const key = graphCacheFingerprint(filter);
  if (!graphCache || graphCacheKey !== key) {
    graphCacheKey = key;
    graphCache = buildStationGraph(nodeMap(), filter);
  }
  return graphCache;
}

function buildStationGraph(
  nodes: Map<string, import("@/types/rail").MapNode>,
  filter: RouteCollectionFilter = {},
) {
  const adj = new Map<string, GraphEdge[]>();

  const push = (from: string, edge: GraphEdge) => {
    const list = adj.get(from);
    if (list) list.push(edge);
    else adj.set(from, [edge]);
  };

  for (const route of railNetwork.routes) {
    if (!routeVisibleInFilter(route, filter)) continue;
    const ids = route.nodeIds;
    for (let i = 0; i < ids.length - 1; i++) {
      const from = ids[i];
      const to = ids[i + 1];
      const a = stationDisplayLngLat(from, nodes);
      const b = stationDisplayLngLat(to, nodes);
      if (!a || !b) continue;
      const weight = haversineKm(a, b);
      push(from, { to, routeId: route.id, weight });
      push(to, { to: from, routeId: route.id, weight });
    }
  }

  return adj;
}

function dijkstra(
  adj: Map<string, GraphEdge[]>,
  start: string,
  end: string,
): { stationIds: string[]; legs: JourneyLeg[] } | null {
  if (start === end) return { stationIds: [start], legs: [] };

  const dist = new Map<string, number>([[start, 0]]);
  const prev = new Map<string, string>();
  const prevEdge = new Map<string, GraphEdge>();
  const visited = new Set<string>();
  const heap: string[] = [start];

  while (heap.length) {
    heap.sort((a, b) => (dist.get(a) ?? Infinity) - (dist.get(b) ?? Infinity));
    const u = heap.shift();
    if (!u || visited.has(u)) continue;
    visited.add(u);
    if (u === end) break;

    const du = dist.get(u) ?? Infinity;
    for (const edge of adj.get(u) ?? []) {
      const alt = du + edge.weight;
      if (alt >= (dist.get(edge.to) ?? Infinity)) continue;
      dist.set(edge.to, alt);
      prev.set(edge.to, u);
      prevEdge.set(edge.to, edge);
      if (!visited.has(edge.to) && !heap.includes(edge.to)) heap.push(edge.to);
    }
  }

  if (!prev.has(end)) return null;

  const stationIds: string[] = [end];
  const legs: JourneyLeg[] = [];
  let cur = end;
  while (prev.has(cur)) {
    const p = prev.get(cur)!;
    const edge = prevEdge.get(cur)!;
    legs.unshift({ routeId: edge.routeId, fromId: p, toId: cur });
    stationIds.unshift(p);
    cur = p;
  }

  return { stationIds, legs };
}

function routeCorridorTier(route: RailRoute): number {
  if (route.serviceTier === "conventional") return 3;
  if (route.serviceTier === "high-speed") return 2;
  return 1;
}

/** 같은 노선 nodeIds 안에 출·도착이 있으면 지도 본선 형상으로 연결 (서울↔부산 등) */
function planSingleRouteJourney(
  depStationId: string,
  arrStationId: string,
  filter: RouteCollectionFilter = {},
): StationJourneyPlan | null {
  type Cand = { route: RailRoute; i: number; j: number };
  const candidates: Cand[] = [];

  for (const route of railNetwork.routes) {
    if (!routeVisibleInFilter(route, filter)) continue;
    const i = route.nodeIds.indexOf(depStationId);
    const j = route.nodeIds.indexOf(arrStationId);
    if (i !== -1 && j !== -1) candidates.push({ route, i, j });
  }
  if (!candidates.length) return null;

  candidates.sort((a, b) => {
    const ta = routeCorridorTier(a.route);
    const tb = routeCorridorTier(b.route);
    if (tb !== ta) return tb - ta;
    return Math.abs(b.i - b.j) - Math.abs(a.i - a.j);
  });

  const { route, i, j } = candidates[0];
  const stationIds =
    i <= j
      ? route.nodeIds.slice(i, j + 1)
      : [...route.nodeIds.slice(j, i + 1)].reverse();

  if (stationIds.length < 2) return null;

  const legs: JourneyLeg[] = [];
  for (let k = 0; k < stationIds.length - 1; k++) {
    legs.push({
      routeId: route.id,
      fromId: stationIds[k],
      toId: stationIds[k + 1],
    });
  }

  return { stationIds, legs, routeIds: [route.id] };
}

function legCoordinates(
  leg: JourneyLeg,
  nodes: Map<string, import("@/types/rail").MapNode>,
): [number, number][] {
  const route = findRouteById(leg.routeId);
  if (!route) return [];
  return sliceRouteLeg(route, leg.fromId, leg.toId, nodes);
}

export function planStationJourney(
  depStationId: string,
  arrStationId: string,
  filter: RouteCollectionFilter = {},
): StationJourneyPlan | null {
  if (!depStationId || !arrStationId || depStationId === arrStationId) {
    return null;
  }

  const single = planSingleRouteJourney(depStationId, arrStationId, filter);
  if (single) return single;

  const path = dijkstra(stationGraph(filter), depStationId, arrStationId);
  if (!path) return null;

  const routeIds = [...new Set(path.legs.map((l) => l.routeId))];
  return { ...path, routeIds };
}

export type StationJourneyBuild = {
  coordinates: [number, number][];
  plan: StationJourneyPlan | null;
  /** 선로 그래프로 이어지지 않음 — 직선 등 가짜 경로를 그리지 않음 */
  unroutable: boolean;
};

const UNROUTABLE_BUILD: StationJourneyBuild = {
  coordinates: [],
  plan: null,
  unroutable: true,
};

export function buildStationJourneyCoordinates(
  depStationId: string,
  arrStationId: string,
  filter: RouteCollectionFilter = {},
): StationJourneyBuild {
  const plan = planStationJourney(depStationId, arrStationId, filter);
  if (!plan || plan.legs.length === 0) {
    return UNROUTABLE_BUILD;
  }

  const nodes = nodeMap();
  const out: [number, number][] = [];
  const joinGapKm = 0.35;

  for (const leg of plan.legs) {
    const coords = legCoordinates(leg, nodes);
    if (!coords.length) continue;
    if (out.length) {
      const tail = out[out.length - 1];
      const head = coords[0];
      if (haversineKm(tail, head) > joinGapKm) {
        out.push(head);
      } else {
        coords.shift();
      }
    }
    out.push(...coords);
  }

  if (out.length < 2) {
    return UNROUTABLE_BUILD;
  }

  return { coordinates: out, plan, unroutable: false };
}