import { conventionalLineRoutes } from "@/data/routes/conventional-lines";
import { nodeMap, railNetwork } from "@/data/network";
import { buildRoutePath } from "@/lib/route-path";

const majorConventionalIds = new Set(
  conventionalLineRoutes.map((route) => route.id),
);

export function findRouteById(routeId: string) {
  return railNetwork.routes.find((route) => route.id === routeId);
}

export function isValidRouteId(routeId: string | null | undefined): routeId is string {
  if (!routeId) return false;
  return railNetwork.routes.some((route) => route.id === routeId);
}

/** 메뉴에 pill로 노출할 주요 일반 간선 (conventional-lines.ts) */
export function majorConventionalRoutes() {
  const order = conventionalLineRoutes.map((route) => route.id);
  const routes = railNetwork.routes.filter(
    (route) =>
      route.serviceTier === "conventional" &&
      majorConventionalIds.has(route.id),
  );
  return routes.sort(
    (a, b) => order.indexOf(a.id) - order.indexOf(b.id),
  );
}

export function otherConventionalRoutes() {
  const routes = railNetwork.routes.filter(
    (route) =>
      route.serviceTier === "conventional" &&
      !majorConventionalIds.has(route.id),
  );
  return routes.sort((a, b) =>
    a.shortName.localeCompare(b.shortName, "ko"),
  );
}

/** 노선 강조 시 지도 fitBounds용 */
export function routeBoundsPadding(
  routeId: string,
): [[number, number], [number, number]] | null {
  const route = findRouteById(routeId);
  if (!route) return null;

  const nodes = nodeMap();
  let coords = buildRoutePath(route, nodes);
  if (coords.length < 2) {
    coords = route.nodeIds
      .map((id) => nodes.get(id))
      .filter((node): node is NonNullable<typeof node> => node != null)
      .map((node) => [node.geo.lng, node.geo.lat] as [number, number]);
  }
  if (coords.length < 2) return null;

  const lngs = coords.map((coordinate) => coordinate[0]);
  const lats = coords.map((coordinate) => coordinate[1]);
  const padLng = 0.12;
  const padLat = 0.09;
  return [
    [Math.min(...lngs) - padLng, Math.min(...lats) - padLat],
    [Math.max(...lngs) + padLng, Math.max(...lats) + padLat],
  ];
}