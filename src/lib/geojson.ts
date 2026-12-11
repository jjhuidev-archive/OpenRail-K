import { nodeMap, railNetwork, routesAtNode } from "@/data/network";
import { routeMapLineColor } from "@/data/routes/korail-line-colors";
import { buildRoutePath, stationDisplayLngLat } from "@/lib/route-path";
import type { MapNode, RailRoute } from "@/types/rail";
import type {
  Feature,
  FeatureCollection,
  LineString,
  Point,
} from "geojson";

export function nodeLngLat(
  node: MapNode,
  nodes?: Map<string, MapNode>,
): [number, number] {
  const onLine = nodes ? stationDisplayLngLat(node.id, nodes) : null;
  return onLine ?? [node.geo.lng, node.geo.lat];
}

function lineFeature(
  route: RailRoute,
  nodes: Map<string, MapNode>,
  focusRouteId: string | null,
): Feature<LineString> | null {
  const coordinates = buildRoutePath(route, nodes);
  if (coordinates.length < 2) return null;

  return {
    type: "Feature",
    properties: {
      routeId: route.id,
      name: route.name,
      shortName: route.shortName,
      color:
        focusRouteId === route.id
          ? route.color
          : routeMapLineColor(route),
      operator: route.operator,
      serviceTier: route.serviceTier,
      trackClass:
        route.trackClass ??
        (route.serviceTier === "high-speed" ? "high-speed" : "double"),
      routeStatus: route.routeStatus ?? "operational",
      focused: focusRouteId === route.id,
    },
    geometry: {
      type: "LineString",
      coordinates,
    },
  };
}

/** 정적 GeoJSON 백드롭 없을 때 — 스냅된 노선 형상 우선 */
export function buildNetworkBackdropCollection(): FeatureCollection<LineString> {
  const nodes = nodeMap();
  const features: Feature<LineString>[] = [];

  for (const route of railNetwork.routes) {
    const coordinates = buildRoutePath(route, nodes);
    if (coordinates.length < 2) continue;
    features.push({
      type: "Feature",
      properties: {
        routeId: route.id,
        source: "network",
      },
      geometry: {
        type: "LineString",
        coordinates,
      },
    });
  }

  return { type: "FeatureCollection", features };
}

export type RouteCollectionFilter = {
  includeConventional?: boolean;
  includeKorailHighSpeed?: boolean;
  includeSr?: boolean;
  includeConstruction?: boolean;
};

export function routeVisibleInFilter(
  route: RailRoute,
  filter: RouteCollectionFilter,
): boolean {
  const includeConventional = filter.includeConventional ?? true;
  const includeKorailHighSpeed = filter.includeKorailHighSpeed ?? true;
  const includeSr = filter.includeSr ?? true;
  const includeConstruction = filter.includeConstruction ?? true;
  const underConstruction = route.routeStatus === "under-construction";

  if (underConstruction && !includeConstruction) {
    return false;
  }

  if (route.serviceTier === "conventional") {
    return includeConventional;
  }

  return route.operator === "sr" ? includeSr : includeKorailHighSpeed;
}

export function buildRouteCollection(
  focusRouteId: string | null = null,
  filter: RouteCollectionFilter = {},
): FeatureCollection<LineString> {
  const nodes = nodeMap();
  const features = railNetwork.routes
    .filter((r) => routeVisibleInFilter(r, filter))
    .map((route) => lineFeature(route, nodes, focusRouteId))
    .filter((f): f is Feature<LineString> => f != null);

  return { type: "FeatureCollection", features };
}

export function buildStationCollection(
  focusRouteId: string | null = null,
): FeatureCollection<Point> {
  const nodeIndex = nodeMap();
  const features: Feature<Point>[] = railNetwork.nodes.map((node) => {
    const routes = routesAtNode(node.id);
    const onFocus = focusRouteId
      ? routes.some((r) => r.id === focusRouteId)
      : routes.length > 0;
    const stationMarker =
      routes.length > 0 &&
      routes.every((r) => r.routeStatus === "under-construction")
        ? "construction"
        : "normal";

    return {
      type: "Feature",
      properties: {
        nodeId: node.id,
        name: node.name,
        kind: node.kind,
        stationMarker,
        routeCount: routes.length,
        routeIds: routes.map((r) => r.id).join(","),
        onFocus,
        onNetwork: routes.length > 0,
      },
      geometry: {
        type: "Point",
        coordinates: nodeLngLat(node, nodeIndex),
      },
    };
  });

  return { type: "FeatureCollection", features };
}

export function stationBoundsPadding(): [[number, number], [number, number]] {
  const usedIds = new Set(
    railNetwork.routes.flatMap((r) => r.nodeIds),
  );
  const active = railNetwork.nodes.filter((n) => usedIds.has(n.id));
  const lngs = active.map((n) => n.geo.lng);
  const lats = active.map((n) => n.geo.lat);
  const padLng = 0.35;
  const padLat = 0.25;
  return [
    [Math.min(...lngs) - padLng, Math.min(...lats) - padLat],
    [Math.max(...lngs) + padLng, Math.max(...lats) + padLat],
  ];
}