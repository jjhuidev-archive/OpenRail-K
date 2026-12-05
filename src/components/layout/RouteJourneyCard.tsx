"use client";

import { nodeMap } from "@/data/network";
import { findRouteById } from "@/lib/route-focus";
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
          />
        ))}
      </ol>
      <p className="ork-route-journey__note">
        예시 데이터 · 실제 정차 정보 연결 예정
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

function JourneyStop({
  station,
  stopKind,
}: {
  station: MapNode;
  stopKind: StopKind;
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
      <span
        className={
          isStop
            ? "ork-route-journey__status ork-route-journey__status--stop"
            : "ork-route-journey__status"
        }
      >
        {isStop ? "정차" : "경유"}
      </span>
    </li>
  );
}