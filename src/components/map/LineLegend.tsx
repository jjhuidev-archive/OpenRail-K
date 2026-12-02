"use client";

import { useId, type ReactNode } from "react";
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
  showConventional: boolean;
  onToggleConventional: () => void;
  variant?: "sidebar" | "compact";
};

export function LineLegend({
  focusRouteId,
  onFocus,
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
      <div className="rounded-2xl border border-zinc-200/80 bg-white/90 shadow-md shadow-zinc-900/5 backdrop-blur-md dark:border-zinc-700/80 dark:bg-zinc-900/90">
        <div className="flex flex-col gap-2 p-2">
          {focusBanner}
          <div className="flex gap-2 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <LegendGroup
              label="KORAIL"
              routes={korail}
              focusRouteId={focusRouteId}
              onFocus={onFocus}
              inline
            />
            <span className="w-px shrink-0 self-stretch bg-zinc-200 dark:bg-zinc-700" />
            <LegendGroup
              label="SR"
              routes={sr}
              focusRouteId={focusRouteId}
              onFocus={onFocus}
              inline
            />
            <ConventionalToggle
              showConventional={showConventional}
              onToggleConventional={onToggleConventional}
              conventionalCount={conventionalCount}
              compact
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <section
      className="rounded-2xl border border-zinc-200/80 bg-white dark:border-zinc-700/80 dark:bg-zinc-900/40"
      aria-labelledby="line-legend-heading"
    >
      <h2
        id="line-legend-heading"
        className="border-b border-zinc-200/80 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:border-zinc-700/80"
      >
        노선 강조
      </h2>
      <div className="flex flex-col gap-4 p-4">
        {focusBanner}
        <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
          노선을 선택하면 지도에서 해당 구간을 강조합니다. 일반선{" "}
          {conventionalCount}개(공사·예정 포함)는 표시 여부와 함께 선택할 수
          있습니다.
        </p>

        <LegendBlock>
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            고속철
          </p>
          <LegendGroup
            label="KORAIL"
            routes={korail}
            focusRouteId={focusRouteId}
            onFocus={onFocus}
          />
          <LegendGroup
            label="SR"
            routes={sr}
            focusRouteId={focusRouteId}
            onFocus={onFocus}
          />
        </LegendBlock>

        <ConventionalToggle
          showConventional={showConventional}
          onToggleConventional={onToggleConventional}
          conventionalCount={conventionalCount}
        />

        {showConventional ? (
          <LegendBlock>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              주요 간선
            </p>
            <LegendGroup
              label="일반"
              routes={majorConventional}
              focusRouteId={focusRouteId}
              onFocus={onFocus}
              hideGroupLabel
            />
            {otherConventional.length > 0 ? (
              <details className="group mt-3 rounded-xl border border-zinc-200/80 bg-zinc-50/50 dark:border-zinc-700/80 dark:bg-zinc-950/30">
                <summary className="cursor-pointer list-none px-3 py-2.5 text-sm font-semibold text-zinc-700 marker:content-none dark:text-zinc-200 [&::-webkit-details-marker]:hidden">
                  <span className="flex items-center justify-between gap-2">
                    지선·기타 {otherConventional.length}개
                    <span className="text-xs font-normal text-zinc-500 group-open:rotate-180 dark:text-zinc-400">
                      ▼
                    </span>
                  </span>
                </summary>
                <div className="border-t border-zinc-200/80 px-3 pb-3 pt-2 dark:border-zinc-700/80">
                  <LegendGroup
                    label="기타"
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
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            일반선이 숨겨진 상태입니다. 간선·지선을 보려면 위 표시 스위치를
            켜세요.
          </p>
        )}
      </div>
    </section>
  );
}

function LegendBlock({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-3">{children}</div>;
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
      className="flex items-start justify-between gap-2 rounded-xl border border-blue-200/80 bg-blue-50/90 px-3 py-2.5 dark:border-blue-900/50 dark:bg-blue-950/40"
      role="status"
      aria-live="polite"
      id={liveRegionId}
    >
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-300">
          강조 중
        </p>
        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
          <span
            className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle"
            style={{ backgroundColor: route.color }}
            aria-hidden
          />
          {route.shortName}
          {underConstruction ? (
            <span className="ml-1 text-xs font-medium text-amber-700 dark:text-amber-400">
              (공사)
            </span>
          ) : null}
        </p>
        <p className="truncate text-xs text-zinc-600 dark:text-zinc-400">
          {route.name}
        </p>
      </div>
      <button
        type="button"
        onClick={onClear}
        className="shrink-0 rounded-lg border border-zinc-200/90 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200"
      >
        해제
      </button>
    </div>
  );
}

function ConventionalToggle({
  showConventional,
  onToggleConventional,
  conventionalCount,
  compact,
}: {
  showConventional: boolean;
  onToggleConventional: () => void;
  conventionalCount: number;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onToggleConventional}
      aria-pressed={showConventional}
      className={`${compact ? "shrink-0 self-center" : "w-full"} rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition-colors ${
        showConventional
          ? "border-slate-500 bg-slate-600 text-white"
          : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200"
      }`}
      title={`일반선 ${conventionalCount}노선 표시`}
    >
      일반선 {conventionalCount}노선
      <span className="ml-1 text-xs font-normal opacity-80">
        {showConventional ? "표시 중" : "숨김"}
      </span>
    </button>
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
    <div className={inline ? "flex shrink-0 items-center gap-1.5" : undefined}>
      {hideGroupLabel ? null : (
        <p
          className={
            inline
              ? "shrink-0 pl-1 text-[9px] font-bold uppercase tracking-wide text-zinc-500"
              : "mb-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-500"
          }
        >
          {label}
        </p>
      )}
      <ul
        className={`flex gap-1.5 ${inline ? "flex-nowrap" : "flex-wrap gap-2"}`}
        aria-label={`${label} 노선`}
      >
        {routes.map((route) => {
          const active = focusRouteId === route.id;
          return (
            <li key={route.id}>
              <button
                type="button"
                aria-pressed={active}
                onClick={() => onFocus(active ? null : route.id)}
                className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-left text-xs font-semibold transition-colors ${
                  active
                    ? "border-transparent text-white shadow-sm"
                    : "border border-zinc-200/80 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200"
                }`}
                style={active ? { backgroundColor: route.color } : undefined}
                title={route.name}
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: route.color }}
                  aria-hidden
                />
                {route.shortName}
                {route.routeStatus === "under-construction" ? (
                  <span className="text-[10px] font-normal opacity-80">
                    공사
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}