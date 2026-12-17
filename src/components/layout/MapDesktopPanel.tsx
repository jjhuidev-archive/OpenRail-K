"use client";

import { useEffect, useState } from "react";
import { StationRouteDiagramPanel } from "@/components/layout/StationRouteDiagramPanel";
import { RailSearch } from "@/components/search/RailSearch";
import { MapActiveJourneyStrip } from "@/components/map/MapActiveJourneyStrip";
import {
  TrainSchedulePanel,
  type TrainSchedulePanelProps,
} from "@/components/search/TrainSchedulePanel";

type PanelTab = "routes" | "trains" | "favorites";

export type MapDesktopPanelProps = {
  focusRouteId: string | null;
  selectedNodeId: string | null;
  onFocusRoute: (id: string | null) => void;
  onPickStation: (nodeId: string) => void;
  onPickRoute: (routeId: string) => void;
  onCollapse?: () => void;
  journeySearch?: TrainSchedulePanelProps;
  journeyDepStationId?: string | null;
  journeyArrStationId?: string | null;
  onResetJourney?: () => void;
};

export function MapDesktopPanel({
  focusRouteId,
  selectedNodeId,
  onFocusRoute,
  onPickStation,
  onPickRoute,
  onCollapse,
  journeySearch,
  journeyDepStationId = null,
  journeyArrStationId = null,
  onResetJourney,
}: MapDesktopPanelProps) {
  const [tab, setTab] = useState<PanelTab>("routes");

  useEffect(() => {
    if (selectedNodeId) setTab("routes");
  }, [selectedNodeId]);

  useEffect(() => {
    if (journeySearch?.scheduleReady) {
      setTab("trains");
    }
  }, [journeySearch?.scheduleReady, journeySearch?.autoSearchToken]);

  const handlePickRoute = (routeId: string) => {
    setTab("routes");
    onPickRoute(routeId);
  };

  const handlePickStation = (nodeId: string) => {
    setTab("routes");
    onPickStation(nodeId);
  };

  return (
    <section className="ork-desktop-panel ork-side-panel" aria-label="메뉴">
      <div className="ork-desktop-panel__toolbar">
        <button
          type="button"
          className="ork-panel-icon-btn"
          aria-label="메뉴"
          onClick={onCollapse}
        >
          <MenuIcon />
        </button>
        <div className="ork-panel-search-field">
          <RailSearch
            variant="desktop-toolbar"
            onPickStation={handlePickStation}
            onPickRoute={handlePickRoute}
          />
        </div>
      </div>

      <div className="ork-panel-tabs" role="tablist" aria-label="패널 탭">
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
        <button
          type="button"
          role="tab"
          aria-selected={tab === "favorites"}
          className={`ork-panel-tab ${tab === "favorites" ? "ork-panel-tab--active" : ""}`}
          onClick={() => setTab("favorites")}
        >
          즐겨찾기
        </button>
      </div>

      <div className="ork-desktop-panel__body">
        {tab !== "trains" &&
        onResetJourney &&
        (journeyDepStationId || journeyArrStationId) ? (
          <MapActiveJourneyStrip
            depStationId={journeyDepStationId}
            arrStationId={journeyArrStationId}
            onReset={onResetJourney}
            className="shrink-0"
          />
        ) : null}
        {tab === "routes" ? (
          <StationRouteDiagramPanel
            selectedNodeId={selectedNodeId}
            focusRouteId={focusRouteId}
            onFocusRoute={onFocusRoute}
          />
        ) : tab === "trains" ? (
          <TrainSchedulePanel
            key={`train-panel-${journeySearch?.resetToken ?? 0}`}
            {...(journeySearch ?? {})}
          />
        ) : (
          <p className="ork-desktop-panel__placeholder">즐겨찾기는 준비 중입니다.</p>
        )}
      </div>
    </section>
  );
}

function MenuIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
      <path
        d="M3 6H19M3 11H19M3 16H19"
        stroke="#1B2430"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
