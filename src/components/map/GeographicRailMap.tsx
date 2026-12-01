"use client";

import "maplibre-gl/dist/maplibre-gl.css";

import { Map, Marker, NavigationControl } from "maplibre-gl";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { nodeMap, routesAtNode } from "@/data/network";
import { configureMapLibreWorker } from "@/lib/configure-maplibre";
import { stationBoundsPadding } from "@/lib/geojson";
import { easeMapToStation } from "@/lib/map-station-focus";
import {
  KOREA_MAX_BOUNDS,
  KOREA_MAX_ZOOM,
  KOREA_MIN_ZOOM,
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
import type { RailOperator, RailRoute } from "@/types/rail";

export type GeographicRailMapProps = {
  selectedNodeId: string | null;
  onSelectedNodeIdChange: (id: string | null) => void;
  focusRouteId: string | null;
  mapTheme: MapTheme;
  showConventional: boolean;
  /** 증가할 때마다 전국 뷰로 리셋 */
  resetToken: number;
  /** 검색 등으로 같은 역을 다시 고를 때 지도 이동 재실행 */
  stationFocusToken?: number;
};

export function GeographicRailMap({
  selectedNodeId,
  onSelectedNodeIdChange,
  focusRouteId,
  mapTheme,
  showConventional,
  resetToken,
  stationFocusToken = 0,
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
        void loadOsmRailBackdrop(map!).then(() => {
          if (map) {
            attachRail(map, true, showConventional);
            applySelectedStationOnMapRef.current();
          }
        });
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
    map.setStyle(MAP_STYLE_URLS[mapTheme]);
    map.once("style.load", () => {
      applyKoreanBasemapLabels(map);
      attachRail(map, false, showConventional);
      applySelectedStationOnMapRef.current();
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

  return (
    <div className="absolute inset-0">
      <div
        ref={containerRef}
        className="absolute inset-0 z-0 size-full"
        data-map-theme={mapTheme}
        aria-label="철도 노선 지도"
      />

      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-end">
        <div className="safe-area-px safe-area-pb pointer-events-auto p-3 pt-0 md:max-w-md md:pb-4">
          <div
            className="rounded-2xl border border-zinc-200/80 bg-white/95 px-4 py-3.5 shadow-lg shadow-zinc-900/8 backdrop-blur-md dark:border-zinc-700/80 dark:bg-zinc-900/95 dark:shadow-black/40"
            aria-live="polite"
          >
            {selectedNode ? (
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
                    <RouteChip key={route.id} route={route} />
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
                지도에서 역을 탭하거나 메뉴에서 검색하세요.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function RouteChip({ route }: { route: RailRoute }) {
  const operatorLabel: Record<RailOperator, string> = {
    korail: "KORAIL",
    sr: "SR",
  };
  return (
    <span
      className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-white"
      style={{ backgroundColor: route.color }}
    >
      {operatorLabel[route.operator]} {route.shortName}
      <span className="opacity-80">{route.trainTypes.join("·")}</span>
    </span>
  );
}