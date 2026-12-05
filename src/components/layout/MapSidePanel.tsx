"use client";

import { MapDesktopPanel } from "@/components/layout/MapDesktopPanel";
import { MapMobileSidePanel } from "@/components/layout/MapMobileSidePanel";

export type MapSidePanelProps = {
  focusRouteId: string | null;
  onFocusRoute: (id: string | null) => void;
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
  onCloseMobile?: () => void;
  searchAutoFocus?: boolean;
  onCollapseDesktop?: () => void;
};

export function MapSidePanel(props: MapSidePanelProps) {
  if (props.onCloseMobile) {
    return (
      <MapMobileSidePanel
        focusRouteId={props.focusRouteId}
        onFocusRoute={props.onFocusRoute}
        showKorailHighSpeed={props.showKorailHighSpeed}
        onToggleKorailHighSpeed={props.onToggleKorailHighSpeed}
        showSr={props.showSr}
        onToggleSr={props.onToggleSr}
        showConventional={props.showConventional}
        onToggleConventional={props.onToggleConventional}
        showConstruction={props.showConstruction}
        onToggleConstruction={props.onToggleConstruction}
        onPickStation={props.onPickStation}
        onPickRoute={props.onPickRoute}
        onCloseMobile={props.onCloseMobile}
        searchAutoFocus={props.searchAutoFocus}
      />
    );
  }

  return (
    <MapDesktopPanel
      focusRouteId={props.focusRouteId}
      onFocusRoute={props.onFocusRoute}
      onPickStation={props.onPickStation}
      onPickRoute={props.onPickRoute}
      onCollapse={props.onCollapseDesktop}
    />
  );
}