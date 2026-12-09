"use client";

import { OpenRailFilterChips } from "@/components/layout/OpenRailFilterChips";
import { RailSearch } from "@/components/search/RailSearch";

type MapMobileChromeProps = {
  showKorailHighSpeed: boolean;
  onToggleKorailHighSpeed: () => void;
  showSr: boolean;
  onToggleSr: () => void;
  showConventional: boolean;
  onToggleConventional: () => void;
  showConstruction: boolean;
  onToggleConstruction: () => void;
  onPickStation: (nodeId: string) => void;
  onPickRoute: (routeId: string) => void;
};

/** 시안: 지도 위 플로팅 검색 pill + KTX/SRT/일반선 칩 */
export function MapMobileChrome({
  showKorailHighSpeed,
  onToggleKorailHighSpeed,
  showSr,
  onToggleSr,
  showConventional,
  onToggleConventional,
  showConstruction,
  onToggleConstruction,
  onPickStation,
  onPickRoute,
}: MapMobileChromeProps) {
  return (
    <div className="pointer-events-none flex w-full flex-col gap-2.5 bg-transparent pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="pointer-events-auto px-4">
        <div className="ork-mobile-search-shell w-full min-w-0">
          <SearchIcon />
          <RailSearch
            variant="mobile"
            onPickStation={onPickStation}
            onPickRoute={onPickRoute}
          />
        </div>
      </div>
      <div className="pointer-events-auto w-full overflow-x-auto overscroll-x-contain [-ms-overflow-style:none] [scrollbar-width:none] [-webkit-overflow-scrolling:touch] [&::-webkit-scrollbar]:hidden">
        <OpenRailFilterChips
          variant="mobile-edge"
          ktx={showKorailHighSpeed}
          srt={showSr}
          conventional={showConventional}
          construction={showConstruction}
          onToggleKtx={onToggleKorailHighSpeed}
          onToggleSrt={onToggleSr}
          onToggleConventional={onToggleConventional}
          onToggleConstruction={onToggleConstruction}
        />
      </div>
    </div>
  );
}

function SearchIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      className="shrink-0 text-ork-muted"
      aria-hidden
    >
      <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="2" />
      <path
        d="M14 14 L18 18"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}