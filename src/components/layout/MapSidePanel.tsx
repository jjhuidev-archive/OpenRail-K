"use client";

import { MapDesktopPanel } from "@/components/layout/MapDesktopPanel";
import { MapMobileSidePanel } from "@/components/layout/MapMobileSidePanel";
import type { TrainSchedulePanelProps } from "@/components/search/TrainSchedulePanel";
import type { LineFilterKey, LineFilterState } from "@/lib/line-filter";

export type MapSidePanelProps = {
  focusRouteId: string | null;
  selectedNodeId: string | null;
  onFocusRoute: (id: string | null) => void;
  showKorailHighSpeed: boolean;
  showSr: boolean;
  showConventional: boolean;
  lineFilter: LineFilterState;
  onToggleLineFilter: (key: LineFilterKey) => void;
  onPickStation: (nodeId: string) => void;
  onPickRoute: (routeId: string) => void;
  onCloseMobile?: () => void;
  searchAutoFocus?: boolean;
  onCollapseDesktop?: () => void;
  journeySearch?: TrainSchedulePanelProps;
  journeyDepStationId?: string | null;
  journeyArrStationId?: string | null;
  onResetJourney?: () => void;
};

export function MapSidePanel(props: MapSidePanelProps) {
  if (props.onCloseMobile) {
    return (
      <MapMobileSidePanel
        focusRouteId={props.focusRouteId}
        onFocusRoute={props.onFocusRoute}
        showKorailHighSpeed={props.showKorailHighSpeed}
        showSr={props.showSr}
        showConventional={props.showConventional}
        lineFilter={props.lineFilter}
        onToggleLineFilter={props.onToggleLineFilter}
        onPickStation={props.onPickStation}
        onPickRoute={props.onPickRoute}
        onCloseMobile={props.onCloseMobile}
        searchAutoFocus={props.searchAutoFocus}
        journeySearch={props.journeySearch}
        journeyDepStationId={props.journeyDepStationId}
        journeyArrStationId={props.journeyArrStationId}
        onResetJourney={props.onResetJourney}
      />
    );
  }

  return (
    <MapDesktopPanel
      focusRouteId={props.focusRouteId}
      selectedNodeId={props.selectedNodeId}
      onFocusRoute={props.onFocusRoute}
      onPickStation={props.onPickStation}
      onPickRoute={props.onPickRoute}
      onCollapse={props.onCollapseDesktop}
      journeySearch={props.journeySearch}
      journeyDepStationId={props.journeyDepStationId}
      journeyArrStationId={props.journeyArrStationId}
      onResetJourney={props.onResetJourney}
    />
  );
}