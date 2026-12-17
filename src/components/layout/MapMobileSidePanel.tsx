"use client";

import { useEffect, useState } from "react";
import { LineLegend } from "@/components/map/LineLegend";
import { MapActiveJourneyStrip } from "@/components/map/MapActiveJourneyStrip";
import { OpenRailFilterChips } from "@/components/layout/OpenRailFilterChips";
import { RailSearch } from "@/components/search/RailSearch";
import {
  TrainSchedulePanel,
  type TrainSchedulePanelProps,
} from "@/components/search/TrainSchedulePanel";
import type { LineFilterKey, LineFilterState } from "@/lib/line-filter";

type PanelTab = "routes" | "trains";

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
  journeySearch?: TrainSchedulePanelProps;
  journeyDepStationId?: string | null;
  journeyArrStationId?: string | null;
  onResetJourney?: () => void;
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
  journeySearch,
  journeyDepStationId = null,
  journeyArrStationId = null,
  onResetJourney,
}: MapMobileSidePanelProps) {
  const [tab, setTab] = useState<PanelTab>("routes");
  const trainScheduleInBottomSheet = Boolean(journeySearch?.scheduleReady);

  useEffect(() => {
    if (trainScheduleInBottomSheet) {
      setTab("routes");
    }
  }, [trainScheduleInBottomSheet]);

  const handlePickRoute = (routeId: string) => {
    setTab("routes");
    onPickRoute(routeId);
    onCloseMobile();
  };

  const handlePickStation = (nodeId: string) => {
    setTab("routes");
    onPickStation(nodeId);
    onCloseMobile();
  };

  return (
    <div className="ork-side-panel flex h-full min-h-0 flex-col gap-3 p-5">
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
        onPickStation={handlePickStation}
        onPickRoute={handlePickRoute}
        onAfterPick={onCloseMobile}
        autoFocus={searchAutoFocus}
      />

      <OpenRailFilterChips
        filter={lineFilter}
        onToggle={onToggleLineFilter}
      />

      <div className="ork-panel-tabs shrink-0" role="tablist" aria-label="패널 탭">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "routes"}
          className={`ork-panel-tab ${tab === "routes" ? "ork-panel-tab--active" : ""}`}
          onClick={() => setTab("routes")}
        >
          노선
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "trains"}
          className={`ork-panel-tab ${tab === "trains" ? "ork-panel-tab--active" : ""}`}
          onClick={() => setTab("trains")}
        >
          열차
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col">
        {tab !== "trains" &&
        onResetJourney &&
        (journeyDepStationId || journeyArrStationId) ? (
          <MapActiveJourneyStrip
            depStationId={journeyDepStationId}
            arrStationId={journeyArrStationId}
            onReset={onResetJourney}
            className="mb-2 shrink-0"
          />
        ) : null}
        {tab === "routes" ? (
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
        ) : trainScheduleInBottomSheet ? (
          <p className="ork-desktop-panel__placeholder text-sm leading-relaxed">
            열차 시간표는 화면 하단 패널에서 조회·초기화할 수 있습니다.
          </p>
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto">
            <TrainSchedulePanel
              key={`train-panel-${journeySearch?.resetToken ?? 0}`}
              {...(journeySearch ?? {})}
            />
          </div>
        )}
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