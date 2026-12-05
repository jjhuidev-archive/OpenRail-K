"use client";

import { useId, type CSSProperties, type ReactNode } from "react";
import { railNetwork } from "@/data/network";
import {
  findRouteById,
  majorConventionalRoutes,
  otherConventionalRoutes,
} from "@/lib/route-focus";
import type { RailRoute } from "@/types/rail";

export type LineLegendProps = {
  focusRouteId: string | null;
  onFocus: (id: string | null) => void;
  showKorailHighSpeed: boolean;
  showSr: boolean;
  showConventional: boolean;
  onToggleConventional?: () => void;
  variant?: "sidebar" | "compact";
};

export function LineLegend({
  focusRouteId,
  onFocus,
  showKorailHighSpeed,
  showSr,
  showConventional,
  onToggleConventional,
  variant = "sidebar",
}: LineLegendProps) {
  const liveRegionId = useId();
  const highSpeedRoutes = railNetwork.routes.filter(
    (route) => route.serviceTier === "high-speed",
  );
  const conventionalCount = railNetwork.routes.filter(
    (route) => route.serviceTier === "conventional",
  ).length;
  const korail = highSpeedRoutes.filter((route) => route.operator === "korail");
  const sr = highSpeedRoutes.filter((route) => route.operator === "sr");
  const majorConventional = majorConventionalRoutes();
  const otherConventional = otherConventionalRoutes();
  const focusedRoute = focusRouteId ? findRouteById(focusRouteId) : undefined;

  const focusBanner = focusedRoute ? (
    <ActiveFocusBanner
      route={focusedRoute}
      onClear={() => onFocus(null)}
      liveRegionId={liveRegionId}
    />
  ) : null;

  if (variant === "compact") {
    return (
      <div className="rounded-xl border border-ork-border bg-ork-surface/95 p-2 shadow-[var(--ork-chrome-shadow)]">
        {focusBanner}
        <div className="flex gap-2 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {showKorailHighSpeed ? (
            <LegendGroup
              label="KORAIL"
              routes={korail}
              focusRouteId={focusRouteId}
              onFocus={onFocus}
              inline
            />
          ) : null}
          {showKorailHighSpeed && showSr ? (
            <span
              className="w-px shrink-0 self-stretch bg-ork-border"
              aria-hidden
            />
          ) : null}
          {showSr ? (
            <LegendGroup
              label="SR"
              routes={sr}
              focusRouteId={focusRouteId}
              onFocus={onFocus}
              inline
            />
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <section className="ork-route-focus" aria-labelledby="line-legend-heading">
      <h2 id="line-legend-heading" className="ork-route-focus__title">
        노선 강조
      </h2>
      <div className="ork-route-focus__body">
        {focusBanner}
        <p className="ork-route-focus__lead">
          노선을 선택하면 지도에서 해당 구간을 강조합니다. 일반선{" "}
          {conventionalCount}개(공사·예정 포함)는 표시 여부와 함께 선택할 수
          있습니다.
        </p>

        {(showKorailHighSpeed || showSr) && (
          <LegendBlock>
            <p className="ork-route-focus__group-title">고속철</p>
            {showKorailHighSpeed ? (
              <LegendGroup
                label="KORAIL"
                routes={korail}
                focusRouteId={focusRouteId}
                onFocus={onFocus}
              />
            ) : null}
            {showSr ? (
              <LegendGroup
                label="SR"
                routes={sr}
                focusRouteId={focusRouteId}
                onFocus={onFocus}
              />
            ) : null}
          </LegendBlock>
        )}

        <ConventionalStatusBar
          showConventional={showConventional}
          conventionalCount={conventionalCount}
          onToggle={onToggleConventional}
        />

        {showConventional ? (
          <LegendBlock>
            <p className="ork-route-focus__group-title">주요 간선</p>
            <LegendGroup
              label="주요 간선"
              routes={majorConventional}
              focusRouteId={focusRouteId}
              onFocus={onFocus}
              hideGroupLabel
            />
            {otherConventional.length > 0 ? (
              <details className="ork-route-focus-details group">
                <summary className="ork-route-focus-details__summary">
                  지선·기타 {otherConventional.length}개
                  <span className="ork-route-focus-details__chevron" aria-hidden>
                    ▼
                  </span>
                </summary>
                <div className="ork-route-focus-details__body">
                  <LegendGroup
                    label="지선·기타"
                    routes={otherConventional}
                    focusRouteId={focusRouteId}
                    onFocus={onFocus}
                    hideGroupLabel
                  />
                </div>
              </details>
            ) : null}
          </LegendBlock>
        ) : (
          <p className="ork-route-focus__muted">
            일반선이 숨겨진 상태입니다. 간선·지선을 보려면 위 일반선 표시를
            켜거나 상단 필터에서 일반선을 선택하세요.
          </p>
        )}

        {!showKorailHighSpeed && !showSr && !showConventional ? (
          <p className="ork-route-focus__muted">
            표시할 노선 유형을 선택하세요.
          </p>
        ) : null}
      </div>
    </section>
  );
}

function LegendBlock({ children }: { children: ReactNode }) {
  return <div className="ork-route-focus__block">{children}</div>;
}

function ConventionalStatusBar({
  showConventional,
  conventionalCount,
  onToggle,
}: {
  showConventional: boolean;
  conventionalCount: number;
  onToggle?: () => void;
}) {
  const label = showConventional
    ? `일반선 ${conventionalCount}노선 표시 중`
    : `일반선 ${conventionalCount}노선 숨김`;

  if (!onToggle) {
    return (
      <p
        className={`ork-conventional-bar ork-conventional-bar--static ${
          showConventional ? "ork-conventional-bar--on" : ""
        }`}
        role="status"
      >
        {label}
      </p>
    );
  }

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={showConventional}
      className={`ork-conventional-bar ${
        showConventional ? "ork-conventional-bar--on" : ""
      }`}
      title={`일반선 ${conventionalCount}노선 표시 전환`}
    >
      {label}
    </button>
  );
}

function ActiveFocusBanner({
  route,
  onClear,
  liveRegionId,
}: {
  route: RailRoute;
  onClear: () => void;
  liveRegionId: string;
}) {
  const underConstruction = route.routeStatus === "under-construction";
  return (
    <div
      className="ork-route-focus-banner"
      role="status"
      aria-live="polite"
      id={liveRegionId}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-base font-bold text-ork-ink">{route.shortName}</p>
            <span className="ork-badge">강조 중</span>
          </div>
          <p className="truncate text-xs text-ork-muted">
            {route.name}
            {underConstruction ? " · 공사 구간" : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={onClear}
          className="shrink-0 rounded-lg border border-ork-input-border bg-ork-surface px-3 py-2 text-xs font-medium text-ork-ink"
        >
          해제
        </button>
      </div>
    </div>
  );
}

function LegendGroup({
  label,
  routes,
  focusRouteId,
  onFocus,
  inline,
  hideGroupLabel,
}: {
  label: string;
  routes: RailRoute[];
  focusRouteId: string | null;
  onFocus: (id: string | null) => void;
  inline?: boolean;
  hideGroupLabel?: boolean;
}) {
  if (routes.length === 0) return null;

  return (
    <div
      className={
        inline ? "flex shrink-0 items-center gap-1.5" : "ork-route-focus__group"
      }
    >
      {hideGroupLabel ? null : (
        <p
          className={
            inline
              ? "shrink-0 pl-0.5 text-[10px] font-semibold uppercase tracking-wide text-ork-muted"
              : "ork-route-focus__sub-label"
          }
        >
          {label}
        </p>
      )}
      <ul
        className={`ork-route-chip-row ${inline ? "ork-route-chip-row--inline" : ""}`}
        aria-label={`${label} 노선`}
      >
        {routes.map((route) => (
          <li key={route.id}>
            <RouteChip
              route={route}
              active={focusRouteId === route.id}
              onClick={() =>
                onFocus(focusRouteId === route.id ? null : route.id)
              }
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function RouteChip({
  route,
  active,
  onClick,
}: {
  route: RailRoute;
  active: boolean;
  onClick: () => void;
}) {
  const underConstruction = route.routeStatus === "under-construction";
  const color = underConstruction ? "var(--ork-accent)" : route.color;

  return (
    <button
      type="button"
      aria-pressed={active}
      data-pressed={active ? "true" : "false"}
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
      <span className="ork-route-chip__label">{route.shortName}</span>
      {underConstruction ? (
        <span className="ork-route-chip__tag">공사</span>
      ) : null}
    </button>
  );
}