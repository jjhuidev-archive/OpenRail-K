"use client";

import dynamic from "next/dynamic";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MapAppLayout } from "@/components/layout/MapAppLayout";
import { OpenRailFilterChips } from "@/components/layout/OpenRailFilterChips";
import { MapMobileBottomSheet } from "@/components/layout/MapMobileBottomSheet";
import { MapMobileChrome } from "@/components/layout/MapMobileChrome";
import { MapSidePanel } from "@/components/layout/MapSidePanel";
import type { TrainScheduleResult } from "@/components/search/TrainSchedulePanel";
import {
  isJourneyScheduleReady,
  resolveJourneyTagoStation,
} from "@/lib/journey-tago";
import { tagoStationByOpenRailId } from "@/lib/tago/stations-data";
import { MapActiveJourneyStrip } from "@/components/map/MapActiveJourneyStrip";
import { clearEphemeralMapParams } from "@/lib/journey-url";
import {
  DEFAULT_LINE_FILTER_STATE,
  ensureLineFilterForRoute,
  toggleLineFilter,
  visibilityForLineFilter,
  type LineFilterKey,
} from "@/lib/line-filter";
import type { RouteCollectionFilter } from "@/lib/geojson";
import { JOURNEY_MAP_PATH_NOTICE } from "@/lib/journey-map-notice";
import { findRouteById } from "@/lib/route-focus";
import { buildStationJourneyCoordinates } from "@/lib/station-journey-path";
import { useNarrowViewport } from "@/hooks/use-narrow-viewport";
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

export function MapExperience() {
  const narrowViewport = useNarrowViewport();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [focusRouteId, setFocusRouteId] = useState<string | null>(null);
  const [mapTheme, setMapTheme] = useState<MapTheme>("light");
  const [lineFilter, setLineFilter] = useState(DEFAULT_LINE_FILTER_STATE);
  const { showKorailHighSpeed, showSr, showConventional } =
    visibilityForLineFilter(lineFilter);

  const onToggleLineFilter = useCallback((key: LineFilterKey) => {
    setLineFilter((current) => toggleLineFilter(current, key));
  }, []);
  const [userLocationToken, setUserLocationToken] = useState(0);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);
  const locationNoticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [stationFocusToken, setStationFocusToken] = useState(0);
  const [routeFocusToken, setRouteFocusToken] = useState(0);

  const [journeyDepNodeId, setJourneyDepNodeId] = useState<string | null>(null);
  const [journeyArrNodeId, setJourneyArrNodeId] = useState<string | null>(null);
  const [journeyDate, setJourneyDate] = useState<string | null>(null);
  const [journeyDepStationId, setJourneyDepStationId] = useState<string | null>(
    null,
  );
  const [journeyArrStationId, setJourneyArrStationId] = useState<string | null>(
    null,
  );
  const [journeyResetToken, setJourneyResetToken] = useState(0);
  const [journeyAutoSearchToken, setJourneyAutoSearchToken] = useState(0);
  const [journeyPanelNotice, setJourneyPanelNotice] = useState<string | null>(
    null,
  );
  const journeyDepStationIdRef = useRef<string | null>(null);
  const journeyResetTokenRef = useRef(0);
  const prevJourneyScheduleReadyRef = useRef(false);

  const routeFilter = useMemo<RouteCollectionFilter>(
    () => ({
      includeKorailHighSpeed: showKorailHighSpeed,
      includeSr: showSr,
      includeConventional: showConventional,
      includeConstruction: true,
    }),
    [showKorailHighSpeed, showSr, showConventional],
  );

  useEffect(() => {
    journeyDepStationIdRef.current = journeyDepStationId;
  }, [journeyDepStationId]);

  useEffect(() => {
    journeyResetTokenRef.current = journeyResetToken;
  }, [journeyResetToken]);

  const ephemeralUrlStripped = useRef(false);

  /** 출발·도착·route 쿼리는 URL에 남기지 않음 — 새로고침 시 항상 초기 화면 */
  useEffect(() => {
    if (ephemeralUrlStripped.current) return;
    const params = new URLSearchParams(searchParams.toString());
    const hasEphemeral =
      params.has("from") ||
      params.has("to") ||
      params.has("date") ||
      params.has("route");
    if (!hasEphemeral) {
      ephemeralUrlStripped.current = true;
      return;
    }
    ephemeralUrlStripped.current = true;
    const next = clearEphemeralMapParams(params);
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  const clearMapJourneyMarkers = useCallback(() => {
    setJourneyDepNodeId(null);
    setJourneyArrNodeId(null);
    setJourneyDate(null);
    setJourneyDepStationId(null);
    setJourneyArrStationId(null);
  }, []);

  const onJourneyEndpointClear = useCallback((role: "dep" | "arr") => {
    setJourneyPanelNotice(null);
    if (role === "dep") {
      setJourneyDepNodeId(null);
      setJourneyDepStationId(null);
    } else {
      setJourneyArrNodeId(null);
      setJourneyArrStationId(null);
    }
  }, []);

  const rejectMapJourneyPath = useCallback(() => {
    setJourneyPanelNotice(JOURNEY_MAP_PATH_NOTICE);
    clearMapJourneyMarkers();
    journeyResetTokenRef.current += 1;
    setJourneyResetToken(journeyResetTokenRef.current);
    setJourneyAutoSearchToken(0);
    prevJourneyScheduleReadyRef.current = false;
  }, [clearMapJourneyMarkers]);

  const bumpJourneyAutoSearch = useCallback(() => {
    setJourneyAutoSearchToken((token) => token + 1);
  }, []);

  const clearJourneyState = useCallback(() => {
    clearMapJourneyMarkers();
    setJourneyPanelNotice(null);
    journeyResetTokenRef.current += 1;
    setJourneyResetToken(journeyResetTokenRef.current);
    setJourneyAutoSearchToken(0);
    prevJourneyScheduleReadyRef.current = false;
  }, [clearMapJourneyMarkers]);

  const resetJourney = useCallback(() => {
    clearJourneyState();
    setSelectedNodeId(null);
    setFocusRouteId(null);

    const params = clearEphemeralMapParams(
      new URLSearchParams(searchParams.toString()),
    );
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [clearJourneyState, pathname, router, searchParams]);

  const onJourneyEndpoint = useCallback(
    (role: "dep" | "arr", stationId: string) => {
      const tago = tagoStationByOpenRailId(stationId);
      if (role === "dep") {
        setJourneyPanelNotice(null);
        setJourneyDepStationId(stationId);
        setJourneyDepNodeId(tago?.nodeId ?? null);
        setJourneyArrStationId(null);
        setJourneyArrNodeId(null);
        return;
      }
      const depStationId = journeyDepStationIdRef.current;
      if (
        depStationId &&
        buildStationJourneyCoordinates(depStationId, stationId, routeFilter)
          .unroutable
      ) {
        rejectMapJourneyPath();
        return;
      }
      const depTago = depStationId
        ? tagoStationByOpenRailId(depStationId)
        : null;
      if (depTago?.nodeId) {
        setJourneyDepNodeId(depTago.nodeId);
      }
      setJourneyPanelNotice(null);
      setJourneyArrStationId(stationId);
      setJourneyArrNodeId(tago?.nodeId ?? null);
      setSelectedNodeId(null);
      setFocusRouteId(null);
      bumpJourneyAutoSearch();
    },
    [bumpJourneyAutoSearch, rejectMapJourneyPath, routeFilter],
  );

  const onJourneyResult = useCallback(
    (result: TrainScheduleResult) => {
      if (
        result.scheduleResetToken != null &&
        result.scheduleResetToken !== journeyResetTokenRef.current
      ) {
        return;
      }
      const depSid = result.dep.stationId;
      const arrSid = result.arr.stationId;
      if (
        depSid &&
        arrSid &&
        buildStationJourneyCoordinates(depSid, arrSid, routeFilter).unroutable
      ) {
        rejectMapJourneyPath();
        return;
      }
      setJourneyPanelNotice(null);
      setJourneyDepNodeId(result.dep.nodeId);
      setJourneyArrNodeId(result.arr.nodeId);
      setJourneyDate(result.date);
      setJourneyDepStationId(depSid ?? null);
      setJourneyArrStationId(arrSid ?? null);
    },
    [rejectMapJourneyPath, routeFilter],
  );

  const mapJourneyActive = Boolean(
    journeyDepStationId ||
      journeyArrStationId ||
      journeyDepNodeId ||
      journeyArrNodeId,
  );

  const journeyScheduleReady = useMemo(
    () =>
      isJourneyScheduleReady(
        journeyDepNodeId,
        journeyDepStationId,
        journeyArrNodeId,
        journeyArrStationId,
      ),
    [
      journeyDepNodeId,
      journeyDepStationId,
      journeyArrNodeId,
      journeyArrStationId,
    ],
  );

  useEffect(() => {
    if (journeyScheduleReady && !prevJourneyScheduleReadyRef.current) {
      bumpJourneyAutoSearch();
    }
    prevJourneyScheduleReadyRef.current = journeyScheduleReady;
  }, [journeyScheduleReady, bumpJourneyAutoSearch]);

  const journeySearch = useMemo(() => {
    const depTago = resolveJourneyTagoStation(
      journeyDepNodeId,
      journeyDepStationId,
    );
    const arrTago = resolveJourneyTagoStation(
      journeyArrNodeId,
      journeyArrStationId,
    );
    return {
      initialDepNodeId: depTago?.nodeId ?? journeyDepNodeId,
      initialArrNodeId: arrTago?.nodeId ?? journeyArrNodeId,
      initialDepStationId: journeyDepStationId,
      initialArrStationId: journeyArrStationId,
      initialDate: journeyDate,
      autoSearch: true,
      onJourneyResult,
      resetToken: journeyResetToken,
      onReset: resetJourney,
      mapJourneyActive,
      panelNotice: journeyPanelNotice,
      scheduleReady: journeyScheduleReady,
      autoSearchToken: journeyAutoSearchToken,
      onEndpointClear: onJourneyEndpointClear,
    };
  }, [
    journeyDepNodeId,
    journeyArrNodeId,
    journeyDepStationId,
    journeyArrStationId,
    journeyDate,
    onJourneyResult,
    journeyResetToken,
    resetJourney,
    mapJourneyActive,
    journeyPanelNotice,
    journeyScheduleReady,
    journeyAutoSearchToken,
    onJourneyEndpointClear,
  ]);

  const onFocusRoute = useCallback((id: string | null) => {
    setFocusRouteId(id);
    if (id) {
      const route = findRouteById(id);
      let key: LineFilterKey | null = null;
      if (route?.serviceTier === "conventional") key = "conventional";
      else if (route?.operator === "sr") key = "srt";
      else if (route?.serviceTier === "high-speed") key = "ktx";
      if (key) {
        setLineFilter((current) => ensureLineFilterForRoute(current, key));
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

  useEffect(() => {
    return () => {
      if (locationNoticeTimer.current) {
        clearTimeout(locationNoticeTimer.current);
      }
    };
  }, []);

  const applyStationSelection = useCallback(
    (nodeId: string | null) => {
      if (nodeId === null) {
        setSelectedNodeId(null);
        setFocusRouteId(null);
        return;
      }

      setSelectedNodeId(nodeId);
      setStationFocusToken((token) => token + 1);
      setFocusRouteId(null);
    },
    [],
  );

  const onPickStation = useCallback(
    (nodeId: string) => {
      applyStationSelection(nodeId);
    },
    [applyStationSelection],
  );

  const onClearStation = useCallback(() => {
    applyStationSelection(null);
  }, [applyStationSelection]);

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
          selectedNodeId={selectedNodeId}
          onFocusRoute={onFocusRoute}
          showKorailHighSpeed={showKorailHighSpeed}
          showSr={showSr}
          showConventional={showConventional}
          lineFilter={lineFilter}
          onToggleLineFilter={onToggleLineFilter}
          onPickStation={onPickStation}
          onPickRoute={onPickRoute}
          onCloseMobile={mobile ? closeMobile : undefined}
          onCollapseDesktop={mobile ? undefined : collapseDesktop}
          searchAutoFocus={mobile}
          journeySearch={journeySearch}
          journeyDepStationId={journeyDepStationId}
          journeyArrStationId={journeyArrStationId}
          onResetJourney={resetJourney}
        />
      )}
      map={
        <div className="absolute inset-0 z-0 min-h-0">
          <GeographicRailMap
            selectedNodeId={selectedNodeId}
            onSelectedNodeIdChange={applyStationSelection}
            focusRouteId={focusRouteId}
            onFocusRoute={onFocusRoute}
            mapTheme={mapTheme}
            showKorailHighSpeed={showKorailHighSpeed}
            showSr={showSr}
            showConventional={showConventional}
            userLocationToken={userLocationToken}
            onRequestUserLocation={onGoToUserLocation}
            onUserLocationError={onUserLocationError}
            stationFocusToken={stationFocusToken}
            routeFocusToken={routeFocusToken}
            journeyDepStationId={journeyDepStationId}
            journeyArrStationId={journeyArrStationId}
            onJourneyEndpoint={onJourneyEndpoint}
            mobileStationPinOnly={narrowViewport}
          />
        </div>
      }
      mapChrome={
        locationNotice ? (
          <p className="map-location-notice" role="status">
            {locationNotice}
          </p>
        ) : null
      }
      mobileChrome={
        <MapMobileChrome
          lineFilter={lineFilter}
          onToggleLineFilter={onToggleLineFilter}
          onPickStation={onPickStation}
          onPickRoute={onPickRoute}
        />
      }
      desktopFilterChips={
        <OpenRailFilterChips
          className="pointer-events-auto"
          filter={lineFilter}
          onToggle={onToggleLineFilter}
        />
      }
      mobileFooter={
        <MapMobileBottomSheet
          selectedNodeId={selectedNodeId}
          onDismiss={onClearStation}
          journeyDepStationId={journeyDepStationId}
          journeyArrStationId={journeyArrStationId}
          journeyScheduleReady={journeyScheduleReady}
          journeySearch={journeySearch}
          onSetDeparture={(id) => onJourneyEndpoint("dep", id)}
          onSetArrival={(id) => onJourneyEndpoint("arr", id)}
          panelNotice={journeyPanelNotice}
          journeyStrip={
            journeyDepStationId || journeyArrStationId ? (
              <MapActiveJourneyStrip
                depStationId={journeyDepStationId}
                arrStationId={journeyArrStationId}
                onReset={resetJourney}
                className="map-active-journey-strip--in-sheet"
              />
            ) : null
          }
        />
      }
    />
  );
}