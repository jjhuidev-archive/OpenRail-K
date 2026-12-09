import chainageDoc from "../../data/reference/map-chainage-km.json";

type ChainageRoute = {
  lineRef?: string;
  originStationId?: string;
  byStationId: Record<string, number>;
  notes?: string;
};

const routes = (chainageDoc as { routes: Record<string, ChainageRoute> })
  .routes;

export function hasOfficialChainage(routeId: string): boolean {
  return routeId in routes;
}

export function officialMapKm(
  routeId: string,
  stationId: string,
): number | undefined {
  const entry = routes[routeId];
  const km = entry?.byStationId[stationId];
  return typeof km === "number" ? km : undefined;
}

export function officialChainageMeta(routeId: string): ChainageRoute | undefined {
  return routes[routeId];
}

/** 다음 역까지 노선도 km (둘 다 있을 때만) */
export function officialDeltaKm(
  routeId: string,
  fromStationId: string,
  toStationId: string,
): number | undefined {
  const a = officialMapKm(routeId, fromStationId);
  const b = officialMapKm(routeId, toStationId);
  if (a == null || b == null) return undefined;
  return Math.abs(b - a);
}

export function officialRouteExtentKm(routeId: string): number | undefined {
  const entry = routes[routeId];
  if (!entry) return undefined;
  const values = Object.values(entry.byStationId);
  if (values.length === 0) return undefined;
  return Math.max(...values) - Math.min(...values);
}