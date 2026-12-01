"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import { MapAppLayout } from "@/components/layout/MapAppLayout";
import { MapSidePanel } from "@/components/layout/MapSidePanel";
import type { MapTheme } from "@/lib/map-styles";

const GeographicRailMap = dynamic(
  () =>
    import("./GeographicRailMap").then((mod) => ({
      default: mod.GeographicRailMap,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="absolute inset-0 flex items-center justify-center bg-zinc-200/80 text-sm text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
        지도 불러오는 중…
      </div>
    ),
  },
);

export function MapExperience() {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [focusRouteId, setFocusRouteId] = useState<string | null>(null);
  const [mapTheme, setMapTheme] = useState<MapTheme>("light");
  const [showConventional, setShowConventional] = useState(true);
  const [resetToken, setResetToken] = useState(0);
  const [stationFocusToken, setStationFocusToken] = useState(0);

  const onResetView = useCallback(() => {
    setSelectedNodeId(null);
    setFocusRouteId(null);
    setResetToken((t) => t + 1);
  }, []);

  const onToggleMapTheme = useCallback(() => {
    setMapTheme((t) => (t === "light" ? "dark" : "light"));
  }, []);

  const onPickStation = useCallback((nodeId: string) => {
    setSelectedNodeId(nodeId);
    setFocusRouteId(null);
    setStationFocusToken((t) => t + 1);
  }, []);

  const onPickRoute = useCallback((routeId: string) => {
    setFocusRouteId(routeId);
  }, []);

  return (
    <MapAppLayout
      renderSidePanel={({ mobile, closeMobile, collapseDesktop }) => (
        <MapSidePanel
          focusRouteId={focusRouteId}
          onFocusRoute={setFocusRouteId}
          showConventional={showConventional}
          onToggleConventional={() => setShowConventional((v) => !v)}
          mapTheme={mapTheme}
          onToggleMapTheme={onToggleMapTheme}
          onResetView={onResetView}
          onPickStation={onPickStation}
          onPickRoute={onPickRoute}
          onCloseMobile={mobile ? closeMobile : undefined}
          onCollapseDesktop={mobile ? undefined : collapseDesktop}
          searchAutoFocus={mobile}
        />
      )}
      map={
        <div className="absolute inset-0 min-h-0">
          <GeographicRailMap
            selectedNodeId={selectedNodeId}
            onSelectedNodeIdChange={setSelectedNodeId}
            focusRouteId={focusRouteId}
            mapTheme={mapTheme}
            showConventional={showConventional}
            resetToken={resetToken}
            stationFocusToken={stationFocusToken}
          />
        </div>
      }
    />
  );
}