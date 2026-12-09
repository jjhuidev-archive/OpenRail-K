import chainageDoc from "../../data/reference/map-chainage-km.json";

type ChainageSegment = {
  id: string;
  lineRef?: string;
  originStationId?: string;
  byStationId: Record<string, number>;
};

type ChainageRoute = {
  lineRef?: string;
  originStationId?: string;
  byStationId?: Record<string, number>;
  segments?: ChainageSegment[];
  notes?: string;
  sourceCrop?: string;
};

const routes = (
  chainageDoc as unknown as { routes: Record<string, ChainageRoute> }
).routes;

function segmentList(routeId: string): ChainageSegment[] {
  const entry = routes[routeId];
  if (!entry) return [];
  if (entry.segments?.length) return entry.segments;
  if (entry.byStationId && Object.keys(entry.byStationId).length > 0) {
    return [
      {
        id: "main",
        lineRef: entry.lineRef,
        originStationId: entry.originStationId,
        byStationId: entry.byStationId,
      },
    ];
  }
  return [];
}

function findSegment(
  routeId: string,
  stationId: string,
): ChainageSegment | undefined {
  for (const seg of segmentList(routeId)) {
    if (stationId in seg.byStationId) return seg;
  }
  return undefined;
}

export function hasOfficialChainage(routeId: string): boolean {
  return segmentList(routeId).some(
    (s) => Object.keys(s.byStationId).length > 0,
  );
}

export function officialMapKm(
  routeId: string,
  stationId: string,
): number | undefined {
  const seg = findSegment(routeId, stationId);
  const km = seg?.byStationId[stationId];
  return typeof km === "number" ? km : undefined;
}

export function officialChainageMeta(routeId: string): ChainageRoute | undefined {
  return routes[routeId];
}

/** 같은 chainage 구간(기점) 안에서만 노선도 Δ km */
export function officialDeltaKm(
  routeId: string,
  fromStationId: string,
  toStationId: string,
): number | undefined {
  const segA = findSegment(routeId, fromStationId);
  const segB = findSegment(routeId, toStationId);
  if (!segA || segA !== segB) return undefined;
  const a = segA.byStationId[fromStationId];
  const b = segB.byStationId[toStationId];
  if (a == null || b == null) return undefined;
  return Math.abs(b - a);
}

export function officialRouteExtentKm(routeId: string): number | undefined {
  const values = segmentList(routeId).flatMap((s) =>
    Object.values(s.byStationId),
  );
  if (values.length === 0) return undefined;
  return Math.max(...values) - Math.min(...values);
}