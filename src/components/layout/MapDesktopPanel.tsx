"use client";

import { useState } from "react";
import { RouteJourneyCard } from "@/components/layout/RouteJourneyCard";
import { RailSearch } from "@/components/search/RailSearch";

const DESIGN_DEFAULT_ROUTE_ID = "ktx-gyeongbu";

type PanelTab = "routes" | "trains" | "favorites";

export type MapDesktopPanelProps = {
  focusRouteId: string | null;
  onFocusRoute: (id: string | null) => void;
  onPickStation: (nodeId: string) => void;
  onPickRoute: (routeId: string) => void;
  onCollapse?: () => void;
};

export function MapDesktopPanel({
  focusRouteId,
  onFocusRoute,
  onPickStation,
  onPickRoute,
  onCollapse,
}: MapDesktopPanelProps) {
  const [tab, setTab] = useState<PanelTab>("routes");
  const journeyRouteId = focusRouteId ?? DESIGN_DEFAULT_ROUTE_ID;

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
        <RailSearch
          variant="desktop-toolbar"
          onPickStation={onPickStation}
          onPickRoute={onPickRoute}
        />
        <button
          type="button"
          className="ork-panel-icon-btn ork-panel-icon-btn--search"
          aria-label="검색"
          onClick={() => {
            document
              .querySelector<HTMLInputElement>(
                "[data-rail-search] input[type='search']",
              )
              ?.focus();
          }}
        >
          <SearchIcon />
        </button>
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
        {tab === "routes" ? (
          <RouteJourneyCard
            routeId={journeyRouteId}
            variant="desktop"
            onViewRoute={() => onFocusRoute(journeyRouteId)}
          />
        ) : (
          <p className="ork-desktop-panel__placeholder">
            {tab === "trains"
              ? "열차 조회는 준비 중입니다."
              : "즐겨찾기는 준비 중입니다."}
          </p>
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

function SearchIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden>
      <circle cx="10" cy="10" r="6.5" stroke="#0B5BD3" strokeWidth="2.2" />
      <path
        d="M15 15L19 19"
        stroke="#0B5BD3"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}