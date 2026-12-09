"use client";

import "maplibre-gl/dist/maplibre-gl.css";

import { Map, Marker, NavigationControl } from "maplibre-gl";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { nodeMap, routesAtNode } from "@/data/network";
import { configureMapLibreWorker } from "@/lib/configure-maplibre";
import { stationBoundsPadding } from "@/lib/geojson";
import { routeBoundsPadding } from "@/lib/route-focus";
import { easeMapToStation } from "@/lib/map-station-focus";
import { flyMapToUserLocation, requestUserLocation } from "@/lib/map-user-location";
import { bindNorthUpEnforcer, lockMapView2D } from "@/lib/map-view-lock";
import {
  KOREA_MAX_BOUNDS,
  KOREA_MAX_ZOOM,
  KOREA_MIN_ZOOM,
  MAP_LOCAL_IDEOGRAPH_FONTS,
} from "@/lib/map-bounds";
import { CAPITAL_INSET_BOUNDS } from "@/lib/capital-inset-bounds";
import { applyKoreanBasemapLabels } from "@/lib/map-basemap-labels";
import { MAP_STYLE_URLS, type MapTheme } from "@/lib/map-styles";
import {
  bindStationInteraction,
  ensureRailLayers,
  loadOsmRailBackdrop,
} from "@/components/map/map-layers";
import { loadMarkerImages } from "@/components/map/station-markers";
import {
  removeStationActiveMarker,
  syncStationActiveMarker,
} from "@/components/map/station-active-marker";
export type GeographicRailMapProps = {
  selectedNodeId: string | null;
  onSelectedNodeIdChange: (id: string | null) => void;
  focusRouteId: string | null;
  onFocusRoute?: (id: string | null) => void;
  mapTheme: MapTheme;
  showKorailHighSpeed: boolean;
  showSr: boolean;
  showConventional: boolean;
  showConstruction: boolean;
  /** 증가할 때마다 현재 위치로 지도 이동 */
  userLocationToken: number;
  onUserLocationError?: (message: string) => void;
  /** 검색 등으로 같은 역을 다시 고를 때 지도 이동 재실행 */
  stationFocusToken?: number;
  /** 노선 강조 시 구간 맞춤 */
  routeFocusToken?: number;
  /** 증가할 때마다 수도권 inset 구역으로 이동 */
  capitalInsetToken?: number;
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
  showConstruction,
  userLocationToken,
  onUserLocationError,
  stationFocusToken = 0,
  routeFocusToken = 0,
  capitalInsetToken = 0,
}: GeographicRailMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Map | null>(null);
  const focusRef = useRef<string | null>(null);
  const stationHandlersBound = useRef(false);
  const mapThemeRef = useRef(mapTheme);
  const mapReadyRef = useRef(false);
  const selectedRef = useRef(selectedNodeId);
  const themeEffectSkipped = useRef(false);
  const activeMarkerRef = useRef<Marker | null>(null);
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

  const applySelectedStationOnMap = useCallback(() => {
    const map = mapRef.current;
    if (!map || !mapReadyRef.current) return;
    const id = selectedRef.current;
    const node = id ? nodes.get(id) : undefined;
    if (node) {
      syncStationActiveMarker(map, activeMarkerRef, node, nodes, {
        routes: routesAtNode(node.id),
      });
      easeMapToStation(map, node, nodes);
      return;
    }
    syncStationActiveMarker(map, activeMarkerRef, undefined, nodes);
  }, [nodes]);

  const applySelectedStationOnMapRef = useRef(applySelectedStationOnMap);
  applySelectedStationOnMapRef.current = applySelectedStationOnMap;

  const routeFilter = useMemo(
    () => ({
      includeKorailHighSpeed: showKorailHighSpeed,
      includeSr: showSr,
      includeConventional: showConventional,
      includeConstruction: showConstruction,
    }),
    [showKorailHighSpeed, showSr, showConventional, showConstruction],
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
        bindStationInteraction(map, onSelectNode);
        stationHandlersBound.current = true;
      }
    },
    [onSelectNode],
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

      map.addControl(
        new NavigationControl({ showCompass: false }),
        "bottom-right",
      );

      map.on("load", () => {
        void (async () => {
          map?.resize();
          if (!map) return;
          lockMapView2D(map);
          applyKoreanBasemapLabels(map);
          await loadMarkerImages(map);
          mapReadyRef.current = true;
          attachRail(map, true);
          applySelectedStationOnMapRef.current();
          void loadOsmRailBackdrop(map);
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
      mapRef.current = null;
      stationHandlersBound.current = false;
      mapReadyRef.current = false;
    };
  }, [attachRail]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReadyRef.current) return;
    ensureRailLayers(map, focusRouteId, routeFilter, selectedNodeId);
    if (!selectedNodeId) {
      syncStationActiveMarker(map, activeMarkerRef, undefined, nodes);
    }
  }, [focusRouteId, routeFilter, selectedNodeId, nodes]);

  useEffect(() => {
    if (!themeEffectSkipped.current) {
      themeEffectSkipped.current = true;
      return;
    }
    const map = mapRef.current;
    if (!map || !mapReadyRef.current) return;
    map.setStyle(MAP_STYLE_URLS[mapTheme], {
      localIdeographFontFamily: MAP_LOCAL_IDEOGRAPH_FONTS,
    });
    map.once("style.load", () => {
      void (async () => {
        lockMapView2D(map);
        applyKoreanBasemapLabels(map);
        await loadMarkerImages(map);
        attachRail(map, false);
        applySelectedStationOnMapRef.current();
        void loadOsmRailBackdrop(map);
      })();
    });
  }, [attachRail, mapTheme]);

  useEffect(() => {
    applySelectedStationOnMap();
  }, [applySelectedStationOnMap, selectedNodeId, stationFocusToken]);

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

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReadyRef.current || capitalInsetToken === 0) return;
    map.fitBounds(CAPITAL_INSET_BOUNDS, {
      padding: 32,
      maxZoom: 11,
      duration: 650,
      bearing: 0,
      pitch: 0,
      roll: 0,
    });
  }, [capitalInsetToken]);

  return (
    <div className="absolute inset-0">
      <div
        ref={containerRef}
        className="absolute inset-0 z-0 size-full"
        data-map-theme={mapTheme}
        aria-label="철도 노선 지도"
      />

    </div>
  );
}