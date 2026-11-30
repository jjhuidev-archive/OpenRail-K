"use client";

import "maplibre-gl/dist/maplibre-gl.css";

import { Map, NavigationControl } from "maplibre-gl";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  nodeMap,
  railNetwork,
  routesAtNode,
} from "@/data/network";
import { configureMapLibreWorker } from "@/lib/configure-maplibre";
import { stationBoundsPadding } from "@/lib/geojson";
import {
  KOREA_MAX_BOUNDS,
  KOREA_MAX_ZOOM,
  KOREA_MIN_ZOOM,
} from "@/lib/map-bounds";
import { MAP_STYLE_URLS, type MapTheme } from "@/lib/map-styles";
import {
  bindStationInteraction,
  ensureRailLayers,
  loadOsmRailBackdrop,
} from "@/components/map/map-layers";
import { ExpansionProgress } from "@/components/map/ExpansionProgress";
import type { RailOperator, RailRoute } from "@/types/rail";

export function GeographicRailMap() {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Map | null>(null);
  const focusRef = useRef<string | null>(null);
  const stationHandlersBound = useRef(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [focusRouteId, setFocusRouteId] = useState<string | null>(null);
  const [mapTheme, setMapTheme] = useState<MapTheme>("light");
  const [mapReady, setMapReady] = useState(false);
  const [showConventional, setShowConventional] = useState(true);

  useEffect(() => {
    focusRef.current = focusRouteId;
  }, [focusRouteId]);

  const nodes = nodeMap();
  const selectedNode = selectedNodeId ? nodes.get(selectedNodeId) : undefined;
  const selectedRoutes = selectedNodeId ? routesAtNode(selectedNodeId) : [];

  const onSelectNode = useCallback((id: string) => {
    setSelectedNodeId((cur) => (cur === id ? null : id));
  }, []);

  const attachRail = useCallback(
    (map: Map, bindClicks = false, conventional = true) => {
      ensureRailLayers(map, focusRef.current, conventional);
      if (bindClicks && !stationHandlersBound.current) {
        bindStationInteraction(map, onSelectNode);
        stationHandlersBound.current = true;
      }
    },
    [onSelectNode],
  ); // conventional 토글은 focus effect에서 갱신

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    configureMapLibreWorker();

    const map = new Map({
      container: containerRef.current,
      style: MAP_STYLE_URLS.light,
      bounds: stationBoundsPadding(),
      fitBoundsOptions: { padding: 40, maxZoom: 8 },
      maxBounds: KOREA_MAX_BOUNDS,
      minZoom: KOREA_MIN_ZOOM,
      maxZoom: KOREA_MAX_ZOOM,
      attributionControl: { compact: true },
    });

    map.addControl(new NavigationControl({ showCompass: false }), "top-right");

    map.on("load", () => {
      map.resize();
      void loadOsmRailBackdrop(map).then(() => {
        attachRail(map, true, showConventional);
      });
      setMapReady(true);
    });

    map.on("error", (e) => {
      console.error("[OpenRail-K map]", e.error);
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, [attachRail]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    ensureRailLayers(map, focusRouteId, showConventional);
  }, [focusRouteId, mapReady, showConventional]);

  const toggleMapTheme = () => {
    const next: MapTheme = mapTheme === "light" ? "dark" : "light";
    setMapTheme(next);
    const map = mapRef.current;
    if (!map || !mapReady) return;
    map.setStyle(MAP_STYLE_URLS[next]);
    map.once("style.load", () => attachRail(map, false, showConventional));
  };

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !selectedNodeId) return;
    const node = nodes.get(selectedNodeId);
    if (!node) return;
    map.easeTo({
      center: [node.geo.lng, node.geo.lat],
      zoom: Math.max(map.getZoom(), 9),
      duration: 400,
    });
  }, [mapReady, nodes, selectedNodeId]);

  const resetView = () => {
    const map = mapRef.current;
    if (!map) return;
    map.fitBounds(stationBoundsPadding(), {
      padding: 40,
      maxZoom: 8,
      duration: 500,
    });
    setSelectedNodeId(null);
    setFocusRouteId(null);
  };

  return (
    <div className="w-full">
      <ExpansionProgress />
      <LineLegend
        routes={railNetwork.routes.filter((r) => r.serviceTier === "high-speed")}
        focusRouteId={focusRouteId}
        onFocus={setFocusRouteId}
        showConventional={showConventional}
        onToggleConventional={() => setShowConventional((v) => !v)}
        conventionalCount={
          railNetwork.routes.filter((r) => r.serviceTier === "conventional").length
        }
      />

      <div className="relative h-[min(70vh,560px)] w-full overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800">
        <div ref={containerRef} className="h-full w-full" />
        <p
          className={`absolute bottom-3 left-3 flex items-center gap-2 ${mapTheme === "dark" ? "text-zinc-200" : "text-zinc-700"}`}
        >
          <button
            type="button"
            onClick={resetView}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium shadow-sm hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"
          >
            전국 보기
          </button>
          <button
            type="button"
            onClick={toggleMapTheme}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium shadow-sm hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"
          >
            {mapTheme === "light" ? "다크 지도" : "라이트 지도"}
          </button>
          <button
            type="button"
            onClick={() => setShowConventional((v) => !v)}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium shadow-sm hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"
          >
            {showConventional ? "일반선 숨기기" : "일반선 보기"}
          </button>
        </p>
      </div>

      <div
        className="mt-4 min-h-[5rem] rounded-xl border border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900"
        aria-live="polite"
      >
        {selectedNode ? (
          <div className="flex flex-col gap-2">
            <p className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
              {selectedNode.name}
            </p>
            <div className="flex flex-wrap gap-2">
              {selectedRoutes.map((route) => (
                <RouteChip key={route.id} route={route} />
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            코레일 전 노선·지선·화물선이 아닌, 고속철(KTX·SRT)과 주요 일반
            간선입니다. 전국 역 700+ 전체는 OSM 데이터 병합으로 확장 예정입니다.
          </p>
        )}
      </div>
    </div>
  );
}

function LineLegend({
  routes,
  focusRouteId,
  onFocus,
  showConventional,
  onToggleConventional,
  conventionalCount,
}: {
  routes: RailRoute[];
  focusRouteId: string | null;
  onFocus: (id: string | null) => void;
  showConventional: boolean;
  onToggleConventional: () => void;
  conventionalCount: number;
}) {
  const korail = routes.filter((r) => r.operator === "korail");
  const sr = routes.filter((r) => r.operator === "sr");

  return (
    <div className="mb-4 space-y-2">
      <LegendGroup
        label="KORAIL"
        routes={korail}
        focusRouteId={focusRouteId}
        onFocus={onFocus}
      />
      <LegendGroup
        label="SR (SRT)"
        routes={sr}
        focusRouteId={focusRouteId}
        onFocus={onFocus}
      />
      <div className="flex flex-wrap items-center gap-2 border-t border-zinc-200 pt-2 dark:border-zinc-800">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
          일반 철도 간선 ({conventionalCount}노선)
        </p>
        <button
          type="button"
          onClick={onToggleConventional}
          className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
            showConventional
              ? "border-slate-500 bg-slate-600 text-white"
              : "border-zinc-200 bg-white text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900"
          }`}
        >
          {showConventional ? "표시 중" : "숨김"}
        </button>
        <span className="text-[10px] text-zinc-500">
          지선·전역 미포함. 회색 선으로 표시됩니다.
        </span>
      </div>
    </div>
  );
}

function LegendGroup({
  label,
  routes,
  focusRouteId,
  onFocus,
}: {
  label: string;
  routes: RailRoute[];
  focusRouteId: string | null;
  onFocus: (id: string | null) => void;
}) {
  return (
    <div>
      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
        {label}
      </p>
      <ul className="flex flex-wrap gap-2" aria-label={`${label} 노선 범례`}>
        {routes.map((route) => {
          const active = focusRouteId === route.id;
          return (
            <li key={route.id}>
              <button
                type="button"
                onClick={() => onFocus(active ? null : route.id)}
                className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-left text-xs font-medium transition-colors ${
                  active
                    ? "border-transparent text-white shadow-sm"
                    : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                }`}
                style={active ? { backgroundColor: route.color } : undefined}
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: route.color }}
                  aria-hidden
                />
                {route.shortName}
              </button>
            </li>
          );
        })}
      </ul>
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
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-white"
      style={{ backgroundColor: route.color }}
    >
      {operatorLabel[route.operator]} {route.shortName}
      <span className="opacity-80">{route.trainTypes.join("·")}</span>
    </span>
  );
}