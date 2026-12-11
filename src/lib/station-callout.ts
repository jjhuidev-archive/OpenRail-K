import { routeMapLineColor } from "@/data/routes/korail-line-colors";
import type { MapNode, RailRoute } from "@/types/rail";

export type StationRouteLine = {
  id: string;
  label: string;
  color: string;
};

export function stationDisplayName(node: MapNode): string {
  const name = node.name.trim();
  return name.endsWith("역") ? name : `${name}역`;
}

export function routeLineLabel(route: RailRoute): string {
  if (route.serviceTier === "high-speed") {
    if (route.operator === "sr") {
      return route.shortName.startsWith("SRT") ? route.shortName : `SRT ${route.shortName}`;
    }
    const base = route.shortName.replace(/선$/, "");
    return `KTX ${base}선`;
  }
  return route.name || route.shortName;
}

function routeSortKey(route: RailRoute): string {
  const tier =
    route.serviceTier === "high-speed"
      ? "0"
      : route.routeStatus === "under-construction"
        ? "2"
        : "1";
  return `${tier}:${routeLineLabel(route)}`;
}

/** 역 콜아웃·시트용 노선 목록 */
export function stationRouteLines(routes: RailRoute[]): StationRouteLine[] {
  const unique = new Map<string, RailRoute>();
  for (const route of routes) {
    unique.set(route.id, route);
  }
  return [...unique.values()]
    .sort((a, b) => routeSortKey(a).localeCompare(routeSortKey(b), "ko"))
    .map((route) => ({
      id: route.id,
      label: routeLineLabel(route),
      color: routeMapLineColor(route),
    }));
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

export function stationRoutesHtml(
  routes: RailRoute[],
  max = 10,
): string {
  const all = stationRouteLines(routes);
  const lines = all.slice(0, max);
  const extra = all.length - lines.length;

  if (lines.length === 0) {
    return `<p class="station-callout__routes-empty">연결 노선 정보 없음</p>`;
  }

  const items = lines
    .map(
      (line) =>
        `<li class="station-callout__route-item"><span class="station-callout__route-swatch" style="background-color:${line.color.replace(/"/g, "")}" aria-hidden="true"></span><span class="station-callout__route-name">${escapeHtml(line.label)}</span></li>`,
    )
    .join("");

  const more =
    extra > 0
      ? `<p class="station-callout__routes-more">외 ${extra}개 노선</p>`
      : "";

  return `<div class="station-callout__routes-block"><p class="station-callout__routes-label">경유 노선</p><ul class="station-callout__routes">${items}</ul>${more}</div>`;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}