"use client";

import dynamic from "next/dynamic";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { MapAppLayout } from "@/components/layout/MapAppLayout";
import { MapSidePanel } from "@/components/layout/MapSidePanel";
import { MapToolButton } from "@/components/map/MapToolButton";
import { findRouteById, isValidRouteId } from "@/lib/route-focus";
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

function readInitialRouteId(searchParams: URLSearchParams): string | null {
  const id = searchParams.get("route");
  return isValidRouteId(id) ? id : null;
}

export function MapExperience() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const initialRouteId = readInitialRouteId(searchParams);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [focusRouteId, setFocusRouteId] = useState<string | null>(initialRouteId);
  const [mapTheme, setMapTheme] = useState<MapTheme>("light");
  const [showConventional, setShowConventional] = useState(true);
  const [resetToken, setResetToken] = useState(0);
  const [stationFocusToken, setStationFocusToken] = useState(0);
  const [routeFocusToken, setRouteFocusToken] = useState(
    initialRouteId ? 1 : 0,
  );

  const urlSyncReady = useRef(false);

  useEffect(() => {
    if (!urlSyncReady.current) {
      urlSyncReady.current = true;
      return;
    }
    const params = new URLSearchParams(searchParams.toString());
    const current = params.get("route");
    if (focusRouteId === current || (!focusRouteId && !current)) return;
    if (focusRouteId) params.set("route", focusRouteId);
    else params.delete("route");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [focusRouteId, pathname, router, searchParams]);

  const onFocusRoute = useCallback((id: string | null) => {
    setFocusRouteId(id);
    if (id) {
      const route = findRouteById(id);
      if (route?.serviceTier === "conventional") {
        setShowConventional(true);
      }
      setRouteFocusToken((token) => token + 1);
    }
  }, []);

  const onResetView = useCallback(() => {
    setSelectedNodeId(null);
    onFocusRoute(null);
    setResetToken((token) => token + 1);
  }, [onFocusRoute]);

  const onToggleMapTheme = useCallback(() => {
    setMapTheme((theme) => (theme === "light" ? "dark" : "light"));
  }, []);

  const onPickStation = useCallback((nodeId: string) => {
    setSelectedNodeId(nodeId);
    setStationFocusToken((token) => token + 1);
  }, []);

  const onPickRoute = useCallback(
    (routeId: string) => {
      onFocusRoute(routeId);
    },
    [onFocusRoute],
  );

  return (
    <MapAppLayout
      renderSidePanel={({ mobile, closeMobile, collapseDesktop }) => (
        <MapSidePanel
          focusRouteId={focusRouteId}
          onFocusRoute={onFocusRoute}
          showConventional={showConventional}
          onToggleConventional={() => setShowConventional((visible) => !visible)}
          mapTheme={mapTheme}
          onToggleMapTheme={onToggleMapTheme}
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
            onFocusRoute={onFocusRoute}
            mapTheme={mapTheme}
            showConventional={showConventional}
            resetToken={resetToken}
            stationFocusToken={stationFocusToken}
            routeFocusToken={routeFocusToken}
            onResetView={onResetView}
          />
        </div>
      }
      mapChrome={
        selectedNodeId ? null : (
          <MapToolButton
            onClick={onResetView}
            label="전국 보기"
            className="map-reset-view-btn shadow-lg shadow-zinc-900/8 backdrop-blur-md dark:shadow-black/40"
          />
        )
      }
    />
  );
}