"use client";

import { nodeMap, routesAtNode } from "@/data/network";
import { routeMapLineColor } from "@/data/routes/korail-line-colors";
import { RouteJourneyCard } from "@/components/layout/RouteJourneyCard";
import { findRouteById } from "@/lib/route-focus";
import { StationRouteList } from "@/components/station/StationRouteList";
import {
  routeLineLabel,
  stationDisplayName,
  stationRouteLines,
} from "@/lib/station-callout";
import type { RailRoute } from "@/types/rail";
import type { CSSProperties } from "react";

type StationRouteDiagramPanelProps = {
  selectedNodeId: string | null;
  focusRouteId: string | null;
  onFocusRoute: (routeId: string | null) => void;
};

export function StationRouteDiagramPanel({
  selectedNodeId,
  focusRouteId,
  onFocusRoute,
}: StationRouteDiagramPanelProps) {
  const node = selectedNodeId ? nodeMap().get(selectedNodeId) : undefined;
  const routes = selectedNodeId ? routesAtNode(selectedNodeId) : [];

  const diagramRouteId =
    focusRouteId && routes.some((r) => r.id === focusRouteId)
      ? focusRouteId
      : routes[0]?.id ?? null;

  if (!selectedNodeId || !node) {
    const route = focusRouteId ? findRouteById(focusRouteId) : null;
    if (route) {
      return (
        <div className="flex min-h-0 flex-1 flex-col gap-3">
          <p className="text-sm text-ork-muted">
            {route.shortName} 노선 · 역을 선택하면 해당 위치가 강조됩니다.
          </p>
          <RouteJourneyCard
            routeId={route.id}
            variant="desktop"
            onViewRoute={() => onFocusRoute(route.id)}
          />
        </div>
      );
    }
    return (
      <p className="ork-desktop-panel__placeholder">
        지도나 검색에서 역을 선택하면 이 역이 속한 노선도가 표시됩니다.
      </p>
    );
  }

  if (routes.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-bold text-[#1b2430]">
          {stationDisplayName(node)}
        </h2>
        <p className="ork-desktop-panel__placeholder">
          이 역에 연결된 노선 데이터가 없습니다.
        </p>
      </div>
    );
  }

  const lineMeta = stationRouteLines(routes);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <header className="shrink-0 space-y-2">
        <h2 className="text-lg font-bold text-[#1b2430]">
          {stationDisplayName(node)}
        </h2>
        <StationRouteList routes={routes} max={8} />
      </header>

      {routes.length > 1 ? (
        <div className="shrink-0">
          <p className="mb-2 text-xs font-semibold text-ork-muted">
            노선도 보기
          </p>
          <ul className="ork-route-chip-row" aria-label="이 역 경유 노선">
            {lineMeta.map((line) => {
              const route = routes.find((r) => r.id === line.id);
              if (!route) return null;
              return (
                <li key={line.id}>
                  <RoutePickChip
                    route={route}
                    label={line.label}
                    active={diagramRouteId === route.id}
                    onClick={() => onFocusRoute(route.id)}
                  />
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {diagramRouteId ? (
        <RouteJourneyCard
          routeId={diagramRouteId}
          variant="desktop"
          highlightStationId={selectedNodeId}
          onViewRoute={() => onFocusRoute(diagramRouteId)}
        />
      ) : null}
    </div>
  );
}

function RoutePickChip({
  route,
  label,
  active,
  onClick,
}: {
  route: RailRoute;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  const underConstruction = route.routeStatus === "under-construction";
  const color = underConstruction ? "var(--ork-accent)" : routeMapLineColor(route);

  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className="ork-route-chip"
      style={
        active
          ? ({
              "--ork-route-chip-color": color,
              borderColor: color,
              backgroundColor: "var(--ork-line-active)",
            } as CSSProperties)
          : ({ "--ork-route-chip-color": color } as CSSProperties)
      }
      title={route.name}
    >
      <span className="ork-route-chip__dot" aria-hidden />
      <span className="ork-route-chip__label">{label}</span>
    </button>
  );
}