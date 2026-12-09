"use client";

import { nodeMap } from "@/data/network";
import { findRouteById } from "@/lib/route-focus";
import {
  haversineKm,
  polylineLengthKm,
  buildRoutePath,
  stationDisplayLngLat,
} from "@/lib/route-path";
import type { MapNode, RailRoute } from "@/types/rail";

type RouteJourneyCardProps = {
  routeId: string | null;
  className?: string;
  variant?: "panel" | "sheet" | "desktop";
  onViewRoute?: () => void;
};

export function RouteJourneyCard({
  routeId,
  className = "",
  variant = "panel",
  onViewRoute,
}: RouteJourneyCardProps) {
  const route = routeId ? findRouteById(routeId) : null;
  if (!route) return null;

  const nodes = nodeMap();
  const stations = route.nodeIds
    .map((id) => nodes.get(id))
    .filter((node): node is MapNode => node != null);

  if (stations.length === 0) return null;

  const title = journeyTitle(stations);
  const badge = journeyBadge(route);
  const routePath = buildRoutePath(route, nodes);
  const totalKm = polylineLengthKm(routePath);
  const segmentKm = segmentKmToNext(stations, nodes);

  const rootClass =
    variant === "desktop"
      ? `ork-route-journey ork-route-journey--desktop ${className}`.trim()
      : `ork-route-journey ork-route-journey--${variant} ${className}`.trim();

  return (
    <div className={rootClass} aria-label={`${route.shortName} 정차 역`}>
      <div className="ork-route-journey__head">
        <p className="ork-route-journey__title">{title}</p>
        <span className="ork-badge">{badge}</span>
      </div>
      {variant === "desktop" ? (
        <div className="ork-route-journey__actions">
          <button
            type="button"
            className="ork-route-journey__btn ork-route-journey__btn--primary"
            onClick={onViewRoute}
          >
            노선 보기
          </button>
          <button
            type="button"
            className="ork-route-journey__btn ork-route-journey__btn--ghost"
            disabled
          >
            즐겨찾기 추가
          </button>
        </div>
      ) : null}
      <ol className="ork-route-journey__list">
        <li className="ork-route-journey__rail" aria-hidden />
        {stations.map((station, index) => (
          <JourneyStop
            key={station.id}
            station={station}
            stopKind={stopKind(station, index, stations.length)}
            nextKm={segmentKm[index]}
          />
        ))}
      </ol>
      <p className="ork-route-journey__note">
        선로 길이 약 {totalKm.toFixed(1)} km (스냅 경로 합) · 역간은 지리 추정
      </p>
    </div>
  );
}

function journeyTitle(stations: MapNode[]): string {
  if (stations.length === 1) return stations[0].name;
  return `${stations[0].name} → ${stations[stations.length - 1].name}`;
}

function journeyBadge(route: RailRoute): string {
  if (route.serviceTier === "high-speed") {
    if (route.operator === "sr") {
      return route.name;
    }
    return `KTX ${route.shortName}선`;
  }
  return route.shortName;
}

type StopKind = "stop" | "pass";

function stopKind(station: MapNode, index: number, total: number): StopKind {
  if (index === 0 || index === total - 1) return "stop";
  if (station.kind === "terminal" || station.kind === "major") return "stop";
  return "pass";
}

function segmentKmToNext(
  stations: MapNode[],
  nodes: ReturnType<typeof nodeMap>,
): (number | null)[] {
  return stations.map((station, index) => {
    if (index >= stations.length - 1) return null;
    const next = stations[index + 1];
    const a = stationDisplayLngLat(station.id, nodes);
    const b = stationDisplayLngLat(next.id, nodes);
    if (!a || !b) return null;
    return haversineKm(a, b);
  });
}

function JourneyStop({
  station,
  stopKind,
  nextKm,
}: {
  station: MapNode;
  stopKind: StopKind;
  nextKm: number | null;
}) {
  const isStop = stopKind === "stop";

  return (
    <li className="ork-route-journey__item">
      <span
        className={
          isStop
            ? "ork-route-journey__dot ork-route-journey__dot--stop"
            : "ork-route-journey__dot ork-route-journey__dot--pass"
        }
        aria-hidden
      />
      <span className={isStop ? undefined : "text-ork-muted"}>{station.name}</span>
      <span className="ork-route-journey__meta">
        {nextKm != null ? (
          <span className="ork-route-journey__km">+{nextKm.toFixed(1)} km</span>
        ) : null}
        <span
          className={
            isStop
              ? "ork-route-journey__status ork-route-journey__status--stop"
              : "ork-route-journey__status"
          }
        >
          {isStop ? "정차" : "경유"}
        </span>
      </span>
    </li>
  );
}