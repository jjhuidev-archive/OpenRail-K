"use client";

import "maplibre-gl/dist/maplibre-gl.css";

import { Map, Marker, NavigationControl } from "maplibre-gl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { nodeMap, routesAtNode } from "@/data/network";
import { configureMapLibreWorker } from "@/lib/configure-maplibre";
import { routeVisibleInFilter, stationBoundsPadding } from "@/lib/geojson";
import { findRouteById, routeBoundsPadding } from "@/lib/route-focus";
import { easeMapToStation, fitMapToJourney } from "@/lib/map-station-focus";
import { flyMapToUserLocation, requestUserLocation } from "@/lib/map-user-location";
import { bindNorthUpEnforcer, lockMapView2D } from "@/lib/map-view-lock";
import {
  KOREA_MAX_BOUNDS,
  KOREA_MAX_ZOOM,
  KOREA_MIN_ZOOM,
  MAP_LOCAL_IDEOGRAPH_FONTS,
} from "@/lib/map-bounds";
import { applyKoreanBasemapLabels } from "@/lib/map-basemap-labels";
import { MAP_STYLE_URLS, type MapTheme } from "@/lib/map-styles";
import {
  applyJourneyRouteHighlight,
  bindStationInteraction,
  ensureRailLayers,
  loadOsmRailBackdrop,
  updateJourneyPath,
} from "@/components/map/map-layers";
import { buildStationJourneyCoordinates } from "@/lib/station-journey-path";
import { nodeLngLat, type RouteCollectionFilter } from "@/lib/geojson";
import { createPin, loadMarkerImages } from "@/components/map/station-markers";
import {
  removeStationActiveMarker,
  syncStationActiveMarker,
  syncStationSelectionPin,
} from "@/components/map/station-active-marker";
import { UserLocationControl } from "@/components/map/user-location-control";

function visibleJourneyRouteIds(
  routeIds: string[],
  filter: RouteCollectionFilter,
): string[] {
  return routeIds.filter((id) => {
    const route = findRouteById(id);
    return route != null && routeVisibleInFilter(route, filter);
  });
}

export type GeographicRailMapProps = {
  selectedNodeId: string | null;
  onSelectedNodeIdChange: (id: string | null) => void;
  focusRouteId: string | null;
  onFocusRoute?: (id: string | null) => void;
  mapTheme: MapTheme;
  showKorailHighSpeed: boolean;
  showSr: boolean;
  showConventional: boolean;
  /** 증가할 때마다 현재 위치로 지도 이동 */
  userLocationToken: number;
  onRequestUserLocation?: () => void;
  onUserLocationError?: (message: string) => void;
  /** 검색 등으로 같은 역을 다시 고를 때 지도 이동 재실행 */
  stationFocusToken?: number;
  /** 노선 강조 시 구간 맞춤 */
  routeFocusToken?: number;
  /** 출발·도착 조회 시 지도 핀 (OpenRail stationId) */
  journeyDepStationId?: string | null;
  journeyArrStationId?: string | null;
  onJourneyEndpoint?: (role: "dep" | "arr", stationId: string) => void;
  /** 모바일: 지도 위 콜아웃 대신 핀만 */
  mobileStationPinOnly?: boolean;
};

export function GeographicRailMap({
  selectedNodeId,
  onSelectedNodeIdChange,
  focusRouteId,
  onFocusRoute,
  mapTheme,
  showKorailHighSpeed,
  showSr,
  showConventional,
  userLocationToken,
  onRequestUserLocation,
  onUserLocationError,
  stationFocusToken = 0,
  routeFocusToken = 0,
  journeyDepStationId = null,
  journeyArrStationId = null,
  onJourneyEndpoint,
  mobileStationPinOnly = false,
}: GeographicRailMapProps) {
  const [routesLoading, setRoutesLoading] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Map | null>(null);
  const focusRef = useRef<string | null>(null);
  const stationHandlersBound = useRef(false);
  const mapThemeRef = useRef(mapTheme);
  const mapReadyRef = useRef(false);
  const selectedRef = useRef(selectedNodeId);
  const themeEffectSkipped = useRef(false);
  const activeMarkerRef = useRef<Marker | null>(null);
  const journeyStartRef = useRef<Marker | null>(null);
  const journeyEndRef = useRef<Marker | null>(null);
  const lastFittedJourneyKeyRef = useRef("");
  const journeyDepRef = useRef(journeyDepStationId);
  const journeyArrRef = useRef(journeyArrStationId);
  const onJourneyEndpointRef = useRef(onJourneyEndpoint);
  const mobilePinOnlyRef = useRef(mobileStationPinOnly);

  useEffect(() => {
    mobilePinOnlyRef.current = mobileStationPinOnly;
  }, [mobileStationPinOnly]);

  useEffect(() => {
    journeyDepRef.current = journeyDepStationId;
    journeyArrRef.current = journeyArrStationId;
  }, [journeyDepStationId, journeyArrStationId]);

  useEffect(() => {
    onJourneyEndpointRef.current = onJourneyEndpoint;
  }, [onJourneyEndpoint]);

  const userLocationControlRef = useRef<UserLocationControl | null>(null);
  const onRequestUserLocationRef = useRef(onRequestUserLocation);
  onRequestUserLocationRef.current = onRequestUserLocation;
  useEffect(() => {
    focusRef.current = focusRouteId;
  }, [focusRouteId]);

  useEffect(() => {
    selectedRef.current = selectedNodeId;
  }, [selectedNodeId]);

  useEffect(() => {
    mapThemeRef.current = mapTheme;
  }, [mapTheme]);

  const nodes = useMemo(() => nodeMap(), []);

  const onSelectNode = useCallback(
    (id: string) => {
      onSelectedNodeIdChange(selectedRef.current === id ? null : id);
    },
    [onSelectedNodeIdChange],
  );

  const onClearStation = useCallback(() => {
    if (selectedRef.current) onSelectedNodeIdChange(null);
  }, [onSelectedNodeIdChange]);

  const applySelectedStationOnMap = useCallback(() => {
    const map = mapRef.current;
    if (!map || !mapReadyRef.current) return;
    const id = selectedRef.current;
    const node = id ? nodes.get(id) : undefined;
    if (node) {
      if (mobilePinOnlyRef.current) {
        syncStationSelectionPin(map, activeMarkerRef, node, nodes);
      } else {
        syncStationActiveMarker(map, activeMarkerRef, node, nodes, {
          routes: routesAtNode(node.id),
          onClose: onClearStation,
          journeyDepStationId: journeyDepRef.current,
          journeyArrStationId: journeyArrRef.current,
          activeStationId: node.id,
          onSetDeparture: () =>
            onJourneyEndpointRef.current?.("dep", node.id),
          onSetArrival: () =>
            onJourneyEndpointRef.current?.("arr", node.id),
        });
      }
      return;
    }
    removeStationActiveMarker(activeMarkerRef);
  }, [
    nodes,
    onClearStation,
    journeyDepStationId,
    journeyArrStationId,
    mobileStationPinOnly,
  ]);

  const easeToSelectedStation = useCallback(() => {
    const map = mapRef.current;
    if (!map || !mapReadyRef.current) return;
    const id = selectedRef.current;
    if (!id) return;
    const node = nodes.get(id);
    if (!node) return;

    const focusOpts = mobilePinOnlyRef.current
      ? { mobileBottomSheet: true as const }
      : undefined;

    const runEase = () => {
      if (selectedRef.current !== id) return;
      easeMapToStation(map, node, nodes, focusOpts);
    };

    runEase();
    if (focusOpts?.mobileBottomSheet) {
      requestAnimationFrame(runEase);
      window.setTimeout(runEase, 120);
    }
  }, [nodes]);

  const applySelectedStationOnMapRef = useRef(applySelectedStationOnMap);
  applySelectedStationOnMapRef.current = applySelectedStationOnMap;

  const routeFilter = useMemo(
    () => ({
      includeKorailHighSpeed: showKorailHighSpeed,
      includeSr: showSr,
      includeConventional: showConventional,
      includeConstruction: true,
    }),
    [showKorailHighSpeed, showSr, showConventional],
  );
  const routeFilterRef = useRef(routeFilter);
  routeFilterRef.current = routeFilter;

  const attachRail = useCallback(
    (map: Map, bindClicks = false) => {
      ensureRailLayers(
        map,
        focusRef.current,
        routeFilterRef.current,
        selectedRef.current,
      );
      if (bindClicks && !stationHandlersBound.current) {
        bindStationInteraction(map, onSelectNode, onClearStation);
        stationHandlersBound.current = true;
      }
    },
    [onClearStation, onSelectNode],
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let map: Map | null = null;
    let unbindNorthUp: (() => void) | undefined;

    const mountMap = () => {
      if (disposed || mapRef.current) return;
      if (container.clientWidth < 4 || container.clientHeight < 4) return;

      configureMapLibreWorker();

      map = new Map({
        container,
        style: MAP_STYLE_URLS[mapThemeRef.current],
        bounds: stationBoundsPadding(),
        fitBoundsOptions: { padding: 40, maxZoom: 8 },
        maxBounds: KOREA_MAX_BOUNDS,
        minZoom: KOREA_MIN_ZOOM,
        maxZoom: KOREA_MAX_ZOOM,
        pitch: 0,
        bearing: 0,
        roll: 0,
        maxPitch: 0,
        dragRotate: false,
        touchPitch: false,
        pitchWithRotate: false,
        attributionControl: { compact: true },
        localIdeographFontFamily: MAP_LOCAL_IDEOGRAPH_FONTS,
      });

      lockMapView2D(map);
      unbindNorthUp = bindNorthUpEnforcer(map);

      map.addControl(new NavigationControl({ showCompass: false }), "bottom-right");
      const userLocationControl = new UserLocationControl(() => {
        onRequestUserLocationRef.current?.();
      });
      map.addControl(userLocationControl, "bottom-right");
      userLocationControlRef.current = userLocationControl;

      map.on("load", () => {
        void (async () => {
          setRoutesLoading(true);
          try {
            map?.resize();
            if (!map) return;
            lockMapView2D(map);
            applyKoreanBasemapLabels(map);
            await loadMarkerImages(map);
            mapReadyRef.current = true;
            attachRail(map, true);
            applySelectedStationOnMapRef.current();
            void loadOsmRailBackdrop(map);
          } finally {
            if (!disposed) setRoutesLoading(false);
          }
        })();
      });

      map.on("error", (e) => {
        console.error("[OpenRail-K map]", e.error);
      });

      mapRef.current = map;
      map.resize();
    };

    const ro = new ResizeObserver(() => {
      if (!mapRef.current) {
        mountMap();
      } else {
        mapRef.current.resize();
      }
    });
    ro.observe(container);
    mountMap();
    requestAnimationFrame(() => {
      mountMap();
      mapRef.current?.resize();
    });

    return () => {
      disposed = true;
      unbindNorthUp?.();
      ro.disconnect();
      removeStationActiveMarker(activeMarkerRef);
      map?.remove();
      userLocationControlRef.current = null;
      mapRef.current = null;
      stationHandlersBound.current = false;
      mapReadyRef.current = false;
      setRoutesLoading(true);
    };
  }, [attachRail]);

  useEffect(() => {
    userLocationControlRef.current?.setVisible(!selectedNodeId);
  }, [selectedNodeId]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReadyRef.current) return;
    ensureRailLayers(map, focusRouteId, routeFilter, selectedNodeId);
    if (!selectedNodeId) {
      syncStationActiveMarker(map, activeMarkerRef, undefined, nodes);
    }
    if (journeyDepStationId && journeyArrStationId) {
      const build = buildStationJourneyCoordinates(
        journeyDepStationId,
        journeyArrStationId,
        routeFilter,
      );
      const highlightIds = visibleJourneyRouteIds(
        build.plan?.routeIds ?? [],
        routeFilter,
      );
      updateJourneyPath(
        map,
        !build.unroutable && build.coordinates.length >= 2
          ? build.coordinates
          : null,
      );
      applyJourneyRouteHighlight(
        map,
        focusRouteId,
        Boolean(!build.unroutable && build.coordinates.length >= 2 && build.plan),
        highlightIds,
      );
    }
  }, [
    focusRouteId,
    routeFilter,
    selectedNodeId,
    nodes,
    journeyDepStationId,
    journeyArrStationId,
  ]);

  useEffect(() => {
    if (!themeEffectSkipped.current) {
      themeEffectSkipped.current = true;
      return;
    }
    const map = mapRef.current;
    if (!map || !mapReadyRef.current) return;
    setRoutesLoading(true);
    map.setStyle(MAP_STYLE_URLS[mapTheme], {
      localIdeographFontFamily: MAP_LOCAL_IDEOGRAPH_FONTS,
    });
    map.once("style.load", () => {
      void (async () => {
        try {
          lockMapView2D(map);
          applyKoreanBasemapLabels(map);
          await loadMarkerImages(map);
          attachRail(map, false);
          applySelectedStationOnMapRef.current();
          void loadOsmRailBackdrop(map);
        } finally {
          setRoutesLoading(false);
        }
      })();
    });
  }, [attachRail, mapTheme]);

  useEffect(() => {
    applySelectedStationOnMap();
  }, [
    applySelectedStationOnMap,
    selectedNodeId,
    journeyDepStationId,
    journeyArrStationId,
  ]);

  useEffect(() => {
    easeToSelectedStation();
  }, [easeToSelectedStation, selectedNodeId, stationFocusToken]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReadyRef.current) return;

    journeyStartRef.current?.remove();
    journeyEndRef.current?.remove();
    journeyStartRef.current = null;
    journeyEndRef.current = null;

    const depNode = journeyDepStationId
      ? nodes.get(journeyDepStationId)
      : undefined;
    const arrNode = journeyArrStationId
      ? nodes.get(journeyArrStationId)
      : undefined;

    if (depNode) {
      const [lng, lat] = nodeLngLat(depNode, nodes);
      journeyStartRef.current = createPin("start", [lng, lat]).addTo(map);
    }
    if (arrNode) {
      const [lng, lat] = nodeLngLat(arrNode, nodes);
      journeyEndRef.current = createPin("end", [lng, lat]).addTo(map);
    }

    const journeyKey = `${journeyDepStationId ?? ""}\u0000${journeyArrStationId ?? ""}`;
    if (depNode && arrNode) {
      if (lastFittedJourneyKeyRef.current !== journeyKey) {
        lastFittedJourneyKeyRef.current = journeyKey;
        fitMapToJourney(map, depNode, arrNode, nodes);
      }
    } else {
      lastFittedJourneyKeyRef.current = "";
    }
  }, [journeyDepStationId, journeyArrStationId, nodes]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReadyRef.current) return;

    if (journeyDepStationId && journeyArrStationId) {
      const build = buildStationJourneyCoordinates(
        journeyDepStationId,
        journeyArrStationId,
        routeFilter,
      );
      const highlightIds = visibleJourneyRouteIds(
        build.plan?.routeIds ?? [],
        routeFilter,
      );
      updateJourneyPath(
        map,
        !build.unroutable && build.coordinates.length >= 2
          ? build.coordinates
          : null,
      );
      applyJourneyRouteHighlight(
        map,
        focusRouteId,
        Boolean(!build.unroutable && build.coordinates.length >= 2 && build.plan),
        highlightIds,
      );
      return;
    }

    updateJourneyPath(map, null);
    applyJourneyRouteHighlight(map, focusRouteId, false, []);
  }, [
    journeyDepStationId,
    journeyArrStationId,
    focusRouteId,
    routeFilter,
  ]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReadyRef.current || userLocationToken === 0) return;

    let cancelled = false;
    void requestUserLocation().then((result) => {
      if (cancelled || !mapRef.current) return;
      if (!result.ok) {
        onUserLocationError?.(result.message);
        return;
      }
      flyMapToUserLocation(map, result.longitude, result.latitude);
    });

    return () => {
      cancelled = true;
    };
  }, [userLocationToken, onUserLocationError]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReadyRef.current || routeFocusToken === 0 || !focusRouteId) {
      return;
    }
    const bounds = routeBoundsPadding(focusRouteId);
    if (!bounds) return;
    map.fitBounds(bounds, {
      padding: 56,
      maxZoom: 10,
      duration: 650,
      bearing: 0,
      pitch: 0,
      roll: 0,
    });
  }, [routeFocusToken, focusRouteId]);

  return (
    <div className="absolute inset-0">
      <div
        ref={containerRef}
        className="absolute inset-0 z-0 size-full"
        data-map-theme={mapTheme}
        aria-label="철도 노선 지도"
        aria-busy={routesLoading}
      />

      {routesLoading ? (
        <div
          className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-ork-land/80"
          role="status"
          aria-live="polite"
        >
          <div
            className="size-8 animate-spin rounded-full border-2 border-ork-border border-t-ork-korail"
            aria-hidden
          />
          <p className="text-sm text-ork-muted">노선 불러오는 중…</p>
        </div>
      ) : null}
    </div>
  );
}