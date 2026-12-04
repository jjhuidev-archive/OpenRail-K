"use client";

import "maplibre-gl/dist/maplibre-gl.css";

import { Map, Marker, NavigationControl } from "maplibre-gl";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { nodeMap, routesAtNode } from "@/data/network";
import { configureMapLibreWorker } from "@/lib/configure-maplibre";
import { stationBoundsPadding } from "@/lib/geojson";
import { routeBoundsPadding } from "@/lib/route-focus";
import { easeMapToStation } from "@/lib/map-station-focus";
import {
  KOREA_MAX_BOUNDS,
  KOREA_MAX_ZOOM,
  KOREA_MIN_ZOOM,
  MAP_LOCAL_IDEOGRAPH_FONTS,
} from "@/lib/map-bounds";
import { applyKoreanBasemapLabels } from "@/lib/map-basemap-labels";
import { MAP_STYLE_URLS, type MapTheme } from "@/lib/map-styles";
import {
  bindStationInteraction,
  ensureRailLayers,
  loadOsmRailBackdrop,
} from "@/components/map/map-layers";
import {
  removeStationActiveMarker,
  syncStationActiveMarker,
} from "@/components/map/station-active-marker";
import { MapToolButton } from "@/components/map/MapToolButton";
import type { RailOperator, RailRoute } from "@/types/rail";

export type GeographicRailMapProps = {
  selectedNodeId: string | null;
  onSelectedNodeIdChange: (id: string | null) => void;
  focusRouteId: string | null;
  onFocusRoute?: (id: string | null) => void;
  mapTheme: MapTheme;
  showConventional: boolean;
  /** 증가할 때마다 전국 뷰로 리셋 */
  resetToken: number;
  /** 검색 등으로 같은 역을 다시 고를 때 지도 이동 재실행 */
  stationFocusToken?: number;
  /** 노선 강조 시 구간 맞춤 */
  routeFocusToken?: number;
  /** 역 패널이 열렸을 때 하단 전국 보기 (고정 버튼 대신) */
  onResetView?: () => void;
};

export function GeographicRailMap({
  selectedNodeId,
  onSelectedNodeIdChange,
  focusRouteId,
  onFocusRoute,
  mapTheme,
  showConventional,
  resetToken,
  stationFocusToken = 0,
  routeFocusToken = 0,
  onResetView,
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
  const selectedNode = selectedNodeId ? nodes.get(selectedNodeId) : undefined;
  const selectedRoutes = selectedNodeId ? routesAtNode(selectedNodeId) : [];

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
      syncStationActiveMarker(map, activeMarkerRef, node, nodes);
      easeMapToStation(map, node, nodes);
      return;
    }
    syncStationActiveMarker(map, activeMarkerRef, undefined, nodes);
  }, [nodes]);

  const applySelectedStationOnMapRef = useRef(applySelectedStationOnMap);
  applySelectedStationOnMapRef.current = applySelectedStationOnMap;

  const attachRail = useCallback(
    (map: Map, bindClicks = false, conventional = true) => {
      ensureRailLayers(map, focusRef.current, conventional, selectedRef.current);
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
        attributionControl: { compact: true },
        localIdeographFontFamily: MAP_LOCAL_IDEOGRAPH_FONTS,
      });

      map.addControl(
        new NavigationControl({ showCompass: false }),
        "bottom-right",
      );

      map.on("load", () => {
        map?.resize();
        if (map) applyKoreanBasemapLabels(map);
        mapReadyRef.current = true;
        applySelectedStationOnMapRef.current();
        if (map) {
          attachRail(map, true, showConventional);
          applySelectedStationOnMapRef.current();
          void loadOsmRailBackdrop(map);
        }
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
      ro.disconnect();
      removeStationActiveMarker(activeMarkerRef);
      map?.remove();
      mapRef.current = null;
      stationHandlersBound.current = false;
      mapReadyRef.current = false;
    };
  }, [attachRail, showConventional]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReadyRef.current) return;
    ensureRailLayers(map, focusRouteId, showConventional, selectedNodeId);
    if (!selectedNodeId) {
      syncStationActiveMarker(map, activeMarkerRef, undefined, nodes);
    }
  }, [focusRouteId, showConventional, selectedNodeId, nodes]);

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
      applyKoreanBasemapLabels(map);
      attachRail(map, false, showConventional);
      applySelectedStationOnMapRef.current();
      void loadOsmRailBackdrop(map);
    });
  }, [attachRail, mapTheme, showConventional]);

  useEffect(() => {
    applySelectedStationOnMap();
  }, [applySelectedStationOnMap, selectedNodeId, stationFocusToken]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReadyRef.current || resetToken === 0) return;
    map.fitBounds(stationBoundsPadding(), {
      padding: 40,
      maxZoom: 8,
      duration: 500,
    });
  }, [resetToken]);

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
    });
  }, [routeFocusToken, focusRouteId]);

  return (
    <div className="absolute inset-0">
      <div
        ref={containerRef}
        className="absolute inset-0 z-0 size-full"
        data-map-theme={mapTheme}
        aria-label="철도 노선 지도"
      />

      {selectedNode ? (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-end">
          <div className="safe-area-px safe-area-pb pointer-events-auto flex w-full flex-col items-center gap-2 p-3 pt-0">
            <div
              className="w-full rounded-2xl border border-zinc-200/80 bg-white/95 px-4 py-3.5 shadow-lg shadow-zinc-900/8 backdrop-blur-md md:max-w-md dark:border-zinc-700/80 dark:bg-zinc-900/95 dark:shadow-black/40"
              aria-live="polite"
            >
              <div className="flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-lg font-semibold leading-snug text-zinc-900 dark:text-zinc-50">
                    {selectedNode.name}
                  </p>
                  <button
                    type="button"
                    onClick={() => onSelectedNodeIdChange(null)}
                    className="shrink-0 rounded-full border border-zinc-200/90 bg-zinc-50 px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100 active:bg-zinc-200 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                  >
                    닫기
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedRoutes.map((route) => (
                    <RouteChip
                      key={route.id}
                      route={route}
                      active={focusRouteId === route.id}
                      onFocus={
                        onFocusRoute
                          ? () => onFocusRoute(route.id)
                          : undefined
                      }
                    />
                  ))}
                </div>
              </div>
            </div>
            {onResetView ? (
              <MapToolButton
                onClick={onResetView}
                label="전국 보기"
                className="w-full shadow-lg shadow-zinc-900/8 backdrop-blur-md md:max-w-md dark:shadow-black/40"
              />
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function RouteChip({
  route,
  active,
  onFocus,
}: {
  route: RailRoute;
  active?: boolean;
  onFocus?: () => void;
}) {
  const operatorLabel: Record<RailOperator, string> = {
    korail: "KORAIL",
    sr: "SR",
  };
  const className = `inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-white ${
    onFocus ? "cursor-pointer ring-offset-2 transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80" : ""
  } ${active ? "ring-2 ring-white/90" : ""}`;

  const content = (
    <>
      {operatorLabel[route.operator]} {route.shortName}
      <span className="opacity-80">{route.trainTypes.join("·")}</span>
      {onFocus && !active ? (
        <span className="sr-only">노선 강조</span>
      ) : null}
    </>
  );

  if (!onFocus) {
    return (
      <span className={className} style={{ backgroundColor: route.color }}>
        {content}
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={onFocus}
      className={className}
      style={{ backgroundColor: route.color }}
      aria-pressed={active}
      title={`${route.name} 강조`}
    >
      {content}
    </button>
  );
}