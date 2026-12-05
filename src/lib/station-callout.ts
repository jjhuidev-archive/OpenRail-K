import type { MapNode, RailRoute } from "@/types/rail";

export function stationDisplayName(node: MapNode): string {
  const name = node.name.trim();
  return name.endsWith("역") ? name : `${name}역`;
}

function routeLineLabel(route: RailRoute): string {
  if (route.serviceTier === "high-speed") {
    if (route.operator === "sr") {
      return route.shortName.startsWith("SRT") ? route.shortName : `SRT ${route.shortName}`;
    }
    const base = route.shortName.replace(/선$/, "");
    return `KTX ${base}선`;
  }
  return route.name || route.shortName;
}

/** 시안 부제: 「KTX 경부선 · 호남선 분기 방면」 */
export function stationRouteSubtitle(routes: RailRoute[]): string {
  if (routes.length === 0) return "연결 노선 정보 없음";

  const unique = new Map<string, RailRoute>();
  for (const route of routes) {
    unique.set(route.id, route);
  }
  const labels = [...unique.values()]
    .slice(0, 4)
    .map(routeLineLabel);

  if (labels.length >= 2) {
    return `${labels.join(" · ")} 분기 방면`;
  }
  return labels[0] ?? "연결 노선 정보 없음";
}