import { nodeMap, railNetwork, routesAtNode } from "@/data/network";
import { routeMapLineColor } from "@/data/routes/korail-line-colors";
import { buildRoutePath } from "@/lib/route-path";
import type { MapNode, RailRoute } from "@/types/rail";
import type {
  Feature,
  FeatureCollection,
  LineString,
  Point,
} from "geojson";

export function nodeLngLat(node: MapNode): [number, number] {
  return [node.geo.lng, node.geo.lat];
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
      focused: focusRouteId === route.id,
    },
    geometry: {
      type: "LineString",
      coordinates,
    },
  };
}

/** OSM 미수집 시 전 노선 형상을 얇은 백드롭으로 표시 */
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

export function buildRouteCollection(
  focusRouteId: string | null = null,
  options?: { includeConventional?: boolean },
): FeatureCollection<LineString> {
  const includeConventional = options?.includeConventional ?? true;
  const nodes = nodeMap();
  const features = railNetwork.routes
    .filter(
      (r) => includeConventional || r.serviceTier === "high-speed",
    )
    .map((route) => lineFeature(route, nodes, focusRouteId))
    .filter((f): f is Feature<LineString> => f != null);

  return { type: "FeatureCollection", features };
}

export function buildStationCollection(
  focusRouteId: string | null = null,
): FeatureCollection<Point> {
  const usedIds = new Set(
    railNetwork.routes.flatMap((r) => r.nodeIds),
  );
  const features: Feature<Point>[] = railNetwork.nodes
    .filter((node) => usedIds.has(node.id))
    .map((node) => {
    const routes = routesAtNode(node.id);
    const onFocus = focusRouteId
      ? routes.some((r) => r.id === focusRouteId)
      : true;

    return {
      type: "Feature",
      properties: {
        nodeId: node.id,
        name: node.name,
        kind: node.kind,
        routeCount: routes.length,
        routeIds: routes.map((r) => r.id).join(","),
        onFocus,
      },
      geometry: {
        type: "Point",
        coordinates: nodeLngLat(node),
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