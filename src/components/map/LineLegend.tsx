"use client";

import { railNetwork } from "@/data/network";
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
  const highSpeedRoutes = railNetwork.routes.filter(
    (r) => r.serviceTier === "high-speed",
  );
  const conventionalCount = railNetwork.routes.filter(
    (r) => r.serviceTier === "conventional",
  ).length;
  const korail = highSpeedRoutes.filter((r) => r.operator === "korail");
  const sr = highSpeedRoutes.filter((r) => r.operator === "sr");

  if (variant === "compact") {
    return (
      <div className="rounded-2xl border border-zinc-200/80 bg-white/90 shadow-md shadow-zinc-900/5 backdrop-blur-md dark:border-zinc-700/80 dark:bg-zinc-900/90">
        <div className="flex gap-2 overflow-x-auto p-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
        고속 노선
      </h2>
      <div className="flex flex-col gap-4 p-4">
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
        <ConventionalToggle
          showConventional={showConventional}
          onToggleConventional={onToggleConventional}
          conventionalCount={conventionalCount}
        />
      </div>
    </section>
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
      className={`${compact ? "shrink-0 self-center" : "w-full"} rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition-colors ${
        showConventional
          ? "border-slate-500 bg-slate-600 text-white"
          : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200"
      }`}
      title={`일반 간선 ${conventionalCount}노선`}
    >
      일반 간선 {conventionalCount}노선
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
}: {
  label: string;
  routes: RailRoute[];
  focusRouteId: string | null;
  onFocus: (id: string | null) => void;
  inline?: boolean;
}) {
  return (
    <div className={inline ? "flex shrink-0 items-center gap-1.5" : undefined}>
      <p
        className={
          inline
            ? "shrink-0 pl-1 text-[9px] font-bold uppercase tracking-wide text-zinc-500"
            : "mb-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-500"
        }
      >
        {label}
      </p>
      <ul
        className={`flex gap-1.5 ${inline ? "flex-nowrap" : "flex-wrap gap-2"}`}
        aria-label={`${label} 노선 범례`}
      >
        {routes.map((route) => {
          const active = focusRouteId === route.id;
          return (
            <li key={route.id}>
              <button
                type="button"
                onClick={() => onFocus(active ? null : route.id)}
                className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-left text-xs font-semibold transition-colors ${
                  active
                    ? "border-transparent text-white shadow-sm"
                    : "border border-zinc-200/80 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200"
                }`}
                style={active ? { backgroundColor: route.color } : undefined}
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: route.color }}
                  aria-hidden
                />
                {route.shortName}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}