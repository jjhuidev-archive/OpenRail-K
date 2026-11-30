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
        style: MAP_STYLE_URLS.light,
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
        void loadOsmRailBackdrop(map!).then(() => {
          if (map) attachRail(map, true, showConventional);
        });
        setMapReady(true);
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
      map?.remove();
      mapRef.current = null;
      stationHandlersBound.current = false;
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

  const highSpeedRoutes = railNetwork.routes.filter(
    (r) => r.serviceTier === "high-speed",
  );
  const conventionalCount = railNetwork.routes.filter(
    (r) => r.serviceTier === "conventional",
  ).length;

  return (
    <div className="absolute inset-0">
      <div
        ref={containerRef}
        className="absolute inset-0 z-0 size-full"
        aria-label="철도 노선 지도"
      />

      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col">
        <div className="safe-area-px pointer-events-auto flex flex-col gap-2 p-3 pb-0">
          <ExpansionProgress />
          <LineLegend
            routes={highSpeedRoutes}
            focusRouteId={focusRouteId}
            onFocus={setFocusRouteId}
            showConventional={showConventional}
            onToggleConventional={() => setShowConventional((v) => !v)}
            conventionalCount={conventionalCount}
          />
        </div>

        <div className="flex-1" />

        <div className="safe-area-px safe-area-pb pointer-events-auto flex flex-col gap-2 p-3">
          <div
            className="flex flex-wrap gap-2"
            role="toolbar"
            aria-label="지도 도구"
          >
            <MapToolButton onClick={resetView} label="전국" />
            <MapToolButton
              onClick={toggleMapTheme}
              label={mapTheme === "light" ? "다크" : "라이트"}
            />
            <MapToolButton
              onClick={() => setShowConventional((v) => !v)}
              label={showConventional ? "일반선 끔" : "일반선 켬"}
              active={showConventional}
            />
          </div>

          <div
            className="rounded-2xl border border-zinc-200/80 bg-white/92 px-4 py-3 shadow-lg shadow-zinc-900/8 backdrop-blur-md dark:border-zinc-700/80 dark:bg-zinc-900/92 dark:shadow-black/40"
            aria-live="polite"
          >
            {selectedNode ? (
              <div className="flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                    {selectedNode.name}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedNodeId(null)}
                    className="shrink-0 rounded-full px-2 py-0.5 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    닫기
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedRoutes.map((route) => (
                    <RouteChip key={route.id} route={route} />
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                역·노선을 탭하면 하단 카드에 정보가 표시됩니다. 고속(KTX·SRT)과
                주요 일반 간선 위주입니다.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function MapToolButton({
  onClick,
  label,
  active,
}: {
  onClick: () => void;
  label: string;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3 py-2 text-xs font-semibold shadow-md backdrop-blur-sm transition-colors ${
        active
          ? "border-blue-600/30 bg-blue-600 text-white"
          : "border-zinc-200/80 bg-white/90 text-zinc-800 hover:bg-white dark:border-zinc-600/80 dark:bg-zinc-900/90 dark:text-zinc-100"
      }`}
    >
      {label}
    </button>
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
    <div className="rounded-2xl border border-zinc-200/80 bg-white/90 shadow-md shadow-zinc-900/5 backdrop-blur-md dark:border-zinc-700/80 dark:bg-zinc-900/90">
      <div className="flex gap-2 overflow-x-auto p-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <LegendGroup
          label="KORAIL"
          routes={korail}
          focusRouteId={focusRouteId}
          onFocus={onFocus}
          inline
        />
        <span className="w-px shrink-0 self-stretch bg-zinc-200 dark:bg-zinc-700" />
        <LegendGroup
          label="SR"
          routes={sr}
          focusRouteId={focusRouteId}
          onFocus={onFocus}
          inline
        />
        <span className="w-px shrink-0 self-stretch bg-zinc-200 dark:bg-zinc-700" />
        <button
          type="button"
          onClick={onToggleConventional}
          className={`shrink-0 self-center rounded-full border px-2.5 py-1.5 text-[11px] font-semibold ${
            showConventional
              ? "border-slate-500 bg-slate-600 text-white"
              : "border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
          }`}
          title={`일반 간선 ${conventionalCount}노선`}
        >
          일반 {conventionalCount}
        </button>
      </div>
    </div>
  );
}

function LegendGroup({
  label,
  routes,
  focusRouteId,
  onFocus,
  inline,
}: {
  label: string;
  routes: RailRoute[];
  focusRouteId: string | null;
  onFocus: (id: string | null) => void;
  inline?: boolean;
}) {
  return (
    <div className={inline ? "flex shrink-0 items-center gap-1.5" : undefined}>
      <p
        className={
          inline
            ? "shrink-0 pl-1 text-[9px] font-bold uppercase tracking-wide text-zinc-500"
            : "mb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500"
        }
      >
        {label}
      </p>
      <ul
        className={`flex gap-1.5 ${inline ? "flex-nowrap" : "flex-wrap gap-2"}`}
        aria-label={`${label} 노선 범례`}
      >
        {routes.map((route) => {
          const active = focusRouteId === route.id;
          return (
            <li key={route.id} className="shrink-0">
              <button
                type="button"
                onClick={() => onFocus(active ? null : route.id)}
                className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-left text-[11px] font-semibold transition-colors ${
                  active
                    ? "border-transparent text-white shadow-sm"
                    : "border border-zinc-200/80 bg-white/80 text-zinc-700 hover:bg-white dark:border-zinc-600 dark:bg-zinc-800/80 dark:text-zinc-200"
                }`}
                style={active ? { backgroundColor: route.color } : undefined}
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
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