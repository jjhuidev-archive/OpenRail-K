"use client";

import { nodeMap } from "@/data/network";
import { findRouteById } from "@/lib/route-focus";
import {
  officialChainageMeta,
  officialDeltaKm,
  officialMapKm,
  officialRouteExtentKm,
  hasOfficialChainage,
} from "@/lib/reference-chainage";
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
  /** 역 패널에서 이 역 강조 */
  highlightStationId?: string | null;
};

export function RouteJourneyCard({
  routeId,
  className = "",
  variant = "panel",
  onViewRoute,
  highlightStationId = null,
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
  const pathKm = polylineLengthKm(routePath);
  const officialExtent = officialRouteExtentKm(route.id);
  const segmentKm = segmentKmToNext(route.id, stations, nodes);
  const chainMeta = officialChainageMeta(route.id);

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
            mapKm={officialMapKm(route.id, station.id)}
            isHere={highlightStationId === station.id}
          />
        ))}
      </ol>
      <p className="ork-route-journey__note">
        {hasOfficialChainage(route.id) ? (
          <>
            노선도 누적 km ({chainMeta?.lineRef ?? "정본"}) · 미기재 역은 지리
            추정
            {officialExtent != null
              ? ` · 표 구간 약 ${officialExtent.toFixed(1)} km`
              : ""}
          </>
        ) : (
          <>선로 약 {pathKm.toFixed(1)} km (스냅) · 역간 지리 추정</>
        )}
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

type SegmentHint = { km: number; source: "map" | "geo" };

function segmentKmToNext(
  routeId: string,
  stations: MapNode[],
  nodes: ReturnType<typeof nodeMap>,
): (SegmentHint | null)[] {
  return stations.map((station, index) => {
    if (index >= stations.length - 1) return null;
    const next = stations[index + 1];
    const official = officialDeltaKm(routeId, station.id, next.id);
    if (official != null && official > 0) {
      return { km: official, source: "map" };
    }
    const a = stationDisplayLngLat(station.id, nodes);
    const b = stationDisplayLngLat(next.id, nodes);
    if (!a || !b) return null;
    return { km: haversineKm(a, b), source: "geo" };
  });
}

function JourneyStop({
  station,
  stopKind,
  nextKm,
  mapKm,
  isHere = false,
}: {
  station: MapNode;
  stopKind: StopKind;
  nextKm: SegmentHint | null;
  mapKm?: number;
  isHere?: boolean;
}) {
  const isStop = stopKind === "stop";

  return (
    <li
      className={`ork-route-journey__item ${isHere ? "ork-route-journey__item--here" : ""}`}
    >
      <span
        className={
          isStop
            ? "ork-route-journey__dot ork-route-journey__dot--stop"
            : "ork-route-journey__dot ork-route-journey__dot--pass"
        }
        aria-hidden
      />
      <span className={isStop ? undefined : "text-ork-muted"}>
        {station.name}
        {mapKm != null ? (
          <span className="ork-route-journey__map-km"> {mapKm.toFixed(1)}</span>
        ) : null}
      </span>
      <span className="ork-route-journey__meta">
        {nextKm != null ? (
          <span
            className={
              nextKm.source === "map"
                ? "ork-route-journey__km ork-route-journey__km--map"
                : "ork-route-journey__km"
            }
            title={
              nextKm.source === "map" ? "노선도 거리" : "지리 추정 거리"
            }
          >
            +{nextKm.km.toFixed(1)} km
          </span>
        ) : null}
        <span
          className={
            isStop
              ? "ork-route-journey__status ork-route-journey__status--stop"
              : "ork-route-journey__status"
          }
        >
          {isHere ? "이 역" : isStop ? "정차" : "경유"}
        </span>
      </span>
    </li>
  );
}