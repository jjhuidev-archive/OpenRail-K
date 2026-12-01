"use client";

import { LineLegend } from "@/components/map/LineLegend";
import { MapToolButton } from "@/components/map/MapToolButton";
import { RailSearch } from "@/components/search/RailSearch";
import type { MapTheme } from "@/lib/map-styles";

export type MapSidePanelProps = {
  focusRouteId: string | null;
  onFocusRoute: (id: string | null) => void;
  showConventional: boolean;
  onToggleConventional: () => void;
  mapTheme: MapTheme;
  onToggleMapTheme: () => void;
  onResetView: () => void;
  onPickStation: (nodeId: string) => void;
  onPickRoute: (routeId: string) => void;
  onCloseMobile?: () => void;
  searchAutoFocus?: boolean;
  onCollapseDesktop?: () => void;
};

export function MapSidePanel({
  focusRouteId,
  onFocusRoute,
  showConventional,
  onToggleConventional,
  mapTheme,
  onToggleMapTheme,
  onResetView,
  onPickStation,
  onPickRoute,
  onCloseMobile,
  searchAutoFocus,
  onCollapseDesktop,
}: MapSidePanelProps) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="safe-area-pt safe-area-px relative z-20 shrink-0 border-b border-zinc-200/80 bg-white px-4 pb-4 pt-3 dark:border-zinc-700/80 dark:bg-zinc-900">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-600 dark:text-blue-400">
              OpenRail-K
            </p>
            <h1 className="text-lg font-semibold leading-tight tracking-tight text-zinc-900 dark:text-zinc-50">
              전국 철도 노선도
            </h1>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              고속·간선·지선
            </p>
          </div>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="chrome-icon-btn rounded-xl border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700 md:hidden"
              aria-label="메뉴 닫기"
              title="메뉴 닫기"
            >
              <CloseIcon />
            </button>
          )}
          {onCollapseDesktop && (
            <button
              type="button"
              onClick={onCollapseDesktop}
              className="chrome-icon-btn hidden rounded-xl border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700 md:inline-flex"
              aria-label="메뉴 접기"
              title="메뉴 접기"
            >
              <ChevronLeftIcon />
            </button>
          )}
        </div>
        <div className="mt-4">
          <RailSearch
            onPickStation={onPickStation}
            onPickRoute={onPickRoute}
            onAfterPick={onCloseMobile}
            autoFocus={searchAutoFocus}
          />
        </div>
      </header>

      <div className="safe-area-px min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">
        <LineLegend
          focusRouteId={focusRouteId}
          onFocus={onFocusRoute}
          showConventional={showConventional}
          onToggleConventional={onToggleConventional}
        />
        <section
          className="rounded-2xl border border-zinc-200/80 bg-white p-4 dark:border-zinc-700/80 dark:bg-zinc-900/40"
          aria-label="지도 도구"
        >
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
            지도
          </h2>
          <div className="flex flex-col gap-2">
            <MapToolButton onClick={onResetView} label="전국 보기" className="w-full" />
            <MapToolButton
              onClick={onToggleMapTheme}
              label={mapTheme === "light" ? "다크 모드" : "라이트 모드"}
              className="w-full"
            />
            <MapToolButton
              onClick={onToggleConventional}
              label={showConventional ? "일반선 숨기기" : "일반선 표시"}
              active={showConventional}
              className="w-full"
            />
          </div>
        </section>
      </div>
    </div>
  );
}

function CloseIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M6 6l12 12M18 6L6 18"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ChevronLeftIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M15 6l-6 6 6 6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}