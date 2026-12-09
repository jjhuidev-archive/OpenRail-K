"use client";

import dynamic from "next/dynamic";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { MapAppLayout } from "@/components/layout/MapAppLayout";
import { OpenRailFilterChips } from "@/components/layout/OpenRailFilterChips";
import { MapMobileBottomSheet } from "@/components/layout/MapMobileBottomSheet";
import { MapMobileChrome } from "@/components/layout/MapMobileChrome";
import { MapMobileNav } from "@/components/layout/MapMobileNav";
import { MapSidePanel } from "@/components/layout/MapSidePanel";
import { KorailOfficialLegend } from "@/components/map/KorailOfficialLegend";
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
      <div className="absolute inset-0 flex items-center justify-center bg-ork-land text-sm text-ork-muted">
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
  const [showKorailHighSpeed, setShowKorailHighSpeed] = useState(true);
  const [showSr, setShowSr] = useState(true);
  const [showConstruction, setShowConstruction] = useState(true);
  const [userLocationToken, setUserLocationToken] = useState(0);
  const [capitalInsetToken, setCapitalInsetToken] = useState(0);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);
  const locationNoticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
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

  const onUserLocationError = useCallback((message: string) => {
    setLocationNotice(message);
    if (locationNoticeTimer.current) {
      clearTimeout(locationNoticeTimer.current);
    }
    locationNoticeTimer.current = setTimeout(() => {
      setLocationNotice(null);
      locationNoticeTimer.current = null;
    }, 4000);
  }, []);

  const onGoToUserLocation = useCallback(() => {
    setUserLocationToken((token) => token + 1);
  }, []);

  const onGoToCapitalInset = useCallback(() => {
    setCapitalInsetToken((token) => token + 1);
  }, []);

  useEffect(() => {
    return () => {
      if (locationNoticeTimer.current) {
        clearTimeout(locationNoticeTimer.current);
      }
    };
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
          showKorailHighSpeed={showKorailHighSpeed}
          onToggleKorailHighSpeed={() =>
            setShowKorailHighSpeed((visible) => !visible)
          }
          showSr={showSr}
          onToggleSr={() => setShowSr((visible) => !visible)}
          showConventional={showConventional}
          onToggleConventional={() => setShowConventional((visible) => !visible)}
          showConstruction={showConstruction}
          onToggleConstruction={() => setShowConstruction((visible) => !visible)}
          onPickStation={onPickStation}
          onPickRoute={onPickRoute}
          onCloseMobile={mobile ? closeMobile : undefined}
          onCollapseDesktop={mobile ? undefined : collapseDesktop}
          searchAutoFocus={mobile}
        />
      )}
      map={
        <div className="absolute inset-0 z-0 min-h-0">
          <GeographicRailMap
            selectedNodeId={selectedNodeId}
            onSelectedNodeIdChange={setSelectedNodeId}
            focusRouteId={focusRouteId}
            onFocusRoute={onFocusRoute}
            mapTheme={mapTheme}
            showKorailHighSpeed={showKorailHighSpeed}
            showSr={showSr}
            showConventional={showConventional}
            showConstruction={showConstruction}
            userLocationToken={userLocationToken}
            onUserLocationError={onUserLocationError}
            stationFocusToken={stationFocusToken}
            routeFocusToken={routeFocusToken}
            capitalInsetToken={capitalInsetToken}
          />
          <div className="pointer-events-none absolute inset-0 z-[5]">
            <div className="ork-map-overlay-stack pointer-events-none absolute bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))] left-2 flex max-w-[min(100%,14rem)] flex-col gap-2 md:bottom-4">
              <div className="pointer-events-auto">
                <KorailOfficialLegend />
              </div>
            </div>
          </div>
        </div>
      }
      mapChrome={
        selectedNodeId ? null : (
          <div className="map-my-location-chrome pointer-events-none flex flex-col items-center gap-2">
            {locationNotice ? (
              <p
                className="pointer-events-auto max-w-[min(100%,18rem)] rounded-lg bg-ork-ink/90 px-3 py-2 text-center text-xs leading-snug text-white shadow-md"
                role="status"
              >
                {locationNotice}
              </p>
            ) : null}
            <div className="pointer-events-auto flex flex-col gap-2">
              <MapToolButton
                onClick={onGoToCapitalInset}
                label="수도권"
                className="shadow-[var(--ork-chrome-shadow)]"
              />
              <MapToolButton
                onClick={onGoToUserLocation}
                label="현재 위치로 보기"
                variant="icon"
              />
            </div>
          </div>
        )
      }
      mobileChrome={
        <MapMobileChrome
          showKorailHighSpeed={showKorailHighSpeed}
          onToggleKorailHighSpeed={() =>
            setShowKorailHighSpeed((visible) => !visible)
          }
          showSr={showSr}
          onToggleSr={() => setShowSr((visible) => !visible)}
          showConventional={showConventional}
          onToggleConventional={() => setShowConventional((visible) => !visible)}
          showConstruction={showConstruction}
          onToggleConstruction={() => setShowConstruction((visible) => !visible)}
          onPickStation={onPickStation}
          onPickRoute={onPickRoute}
        />
      }
      desktopFilterChips={
        <OpenRailFilterChips
          className="pointer-events-auto"
          ktx={showKorailHighSpeed}
          srt={showSr}
          conventional={showConventional}
          construction={showConstruction}
          onToggleKtx={() => setShowKorailHighSpeed((visible) => !visible)}
          onToggleSrt={() => setShowSr((visible) => !visible)}
          onToggleConventional={() => setShowConventional((visible) => !visible)}
          onToggleConstruction={() => setShowConstruction((visible) => !visible)}
        />
      }
      mobileFooter={
        <>
          <MapMobileBottomSheet selectedNodeId={selectedNodeId} />
          <MapMobileNav />
        </>
      }
    />
  );
}