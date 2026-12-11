"use client";

import { LineLegend } from "@/components/map/LineLegend";
import { OpenRailFilterChips } from "@/components/layout/OpenRailFilterChips";
import { RailSearch } from "@/components/search/RailSearch";
import type { LineFilterKey, LineFilterState } from "@/lib/line-filter";

export type MapMobileSidePanelProps = {
  focusRouteId: string | null;
  onFocusRoute: (id: string | null) => void;
  showKorailHighSpeed: boolean;
  showSr: boolean;
  showConventional: boolean;
  lineFilter: LineFilterState;
  onToggleLineFilter: (key: LineFilterKey) => void;
  onPickStation: (nodeId: string) => void;
  onPickRoute: (routeId: string) => void;
  onCloseMobile: () => void;
  searchAutoFocus?: boolean;
};

export function MapMobileSidePanel({
  focusRouteId,
  onFocusRoute,
  showKorailHighSpeed,
  showSr,
  showConventional,
  lineFilter,
  onToggleLineFilter,
  onPickStation,
  onPickRoute,
  onCloseMobile,
  searchAutoFocus,
}: MapMobileSidePanelProps) {
  return (
    <div className="ork-side-panel flex h-full min-h-0 flex-col gap-4 p-5">
      <div className="flex shrink-0 items-center gap-2.5 text-[18px] font-bold text-[#1b2430]">
        <OpenRailMark />
        <span className="min-w-0 flex-1">OpenRail-K</span>
        <button
          type="button"
          onClick={onCloseMobile}
          className="chrome-icon-btn rounded-lg border border-[#c9c5ba] bg-white"
          aria-label="메뉴 닫기"
        >
          <CloseIcon />
        </button>
      </div>

      <RailSearch
        onPickStation={onPickStation}
        onPickRoute={onPickRoute}
        onAfterPick={onCloseMobile}
        autoFocus={searchAutoFocus}
      />

      <OpenRailFilterChips
        filter={lineFilter}
        onToggle={onToggleLineFilter}
      />

      <div className="min-h-0 flex-1 overflow-y-auto">
        <LineLegend
          focusRouteId={focusRouteId}
          onFocus={onFocusRoute}
          showKorailHighSpeed={showKorailHighSpeed}
          showSr={showSr}
          showConventional={showConventional}
          onToggleConventional={() => onToggleLineFilter("conventional")}
        />
      </div>
    </div>
  );
}

function OpenRailMark() {
  return (
    <span className="shrink-0" aria-hidden>
      <svg width="28" height="28" viewBox="0 0 28 28">
        <rect width="28" height="28" rx="8" fill="#0B5BD3" />
        <path
          d="M7 20 C10 10 16 18 21 8"
          stroke="#fff"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
      </svg>
    </span>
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