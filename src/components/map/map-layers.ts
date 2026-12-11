import type {
  ExpressionSpecification,
  GeoJSONSource,
  Map,
  MapLayerMouseEvent,
} from "maplibre-gl";
import type { FeatureCollection } from "geojson";
import {
  buildNetworkBackdropCollection,
  buildRouteCollection,
  buildStationCollection,
  type RouteCollectionFilter,
} from "@/lib/geojson";

export const SOURCE_ROUTES = "rail-routes";
export const SOURCE_STATIONS = "rail-stations";
export const SOURCE_JOURNEY = "rail-journey";
export const LAYER_JOURNEY_CASING = "rail-journey-casing";
export const LAYER_JOURNEY_LINE = "rail-journey-line";

const EMPTY_JOURNEY: FeatureCollection = {
  type: "FeatureCollection",
  features: [],
};
export const LAYER_ROUTE_CASING = "rail-route-casing";
export const LAYER_ROUTE_LINE = "rail-route-line";
export const LAYER_STATION_HALO_TERMINAL = "rail-station-halo-terminal";
export const LAYER_STATION_HALO_MAJOR = "rail-station-halo-major";
export const LAYER_STATION_HALO_STOP = "rail-station-halo-stop";
export const LAYER_STATION_DOT_TERMINAL = "rail-station-dot-terminal";
export const LAYER_STATION_DOT_MAJOR = "rail-station-dot-major";
export const LAYER_STATION_DOT_STOP = "rail-station-dot-stop";
/** @deprecated 분리 레이어 사용 */
export const LAYER_STATION_HALO = LAYER_STATION_HALO_TERMINAL;
export const LAYER_STATION_DOT = LAYER_STATION_DOT_TERMINAL;
/** 보이지 않는 탭/클릭 영역 (시각 halo보다 넓게) */
export const LAYER_STATION_HIT = "rail-station-hit";
export const LAYER_STATION_LABEL_TERMINAL = "rail-station-label-terminal";
export const LAYER_STATION_LABEL_MAJOR = "rail-station-label-major";
export const LAYER_STATION_LABEL_STOP = "rail-station-label-stop";
/** @deprecated 분리 레이어 사용 */
export const LAYER_STATION_LABEL = LAYER_STATION_LABEL_TERMINAL;
/** 선택 역 기본 점·헤일로 (핀 마커와 겹치지 않도록 숨김) */
export const LAYER_STATION_SELECTED_RING = "rail-station-selected-ring";

/** 터치 권장(~44px)에 맞춘 역 선택 히트 반경(px) */
const STATION_HIT_RADIUS = 22;

const STATION_MARKER_BY_KIND = [
  { kind: "terminal", halo: 6.5, dot: 1.75, minZoom: 0 },
  { kind: "major", halo: 5.5, dot: 1.75, minZoom: 7.5 },
  { kind: "stop", halo: 4.5, dot: 1.75, minZoom: 9 },
] as const;

function stationMarkerHaloLayerId(kind: string) {
  return `rail-station-halo-${kind}`;
}

function stationMarkerDotLayerId(kind: string) {
  return `rail-station-dot-${kind}`;
}

function stationHitLayerId(kind: string) {
  return `rail-station-hit-${kind}`;
}

export const STATION_HIT_LAYER_IDS = STATION_MARKER_BY_KIND.map(({ kind }) =>
  stationHitLayerId(kind),
);

function markerRadiusExpr(
  baseRadius: number,
  selectedNodeId: string | null,
): number | ExpressionSpecification {
  if (!selectedNodeId) return baseRadius;
  return ["case", ["==", ["get", "nodeId"], selectedNodeId], 0, baseRadius];
}

/** 주요역 — 종점 다음 단계로 줌이 커질수록 역명 표시 */
const majorLabelZoomOpacityExpr: ExpressionSpecification = [
  "interpolate",
  ["linear"],
  ["zoom"],
  5.5,
  0,
  7.75,
  0,
  8.5,
  0.55,
  9.75,
  1,
];

/** 소역 역명 — 더 확대해야 서서히 표시 */
const stopLabelZoomOpacityExpr: ExpressionSpecification = [
  "interpolate",
  ["linear"],
  ["zoom"],
  5.5,
  0,
  9,
  0,
  9.75,
  0.5,
  10.75,
  0.9,
  11.75,
  1,
];

function basemapTextFont(map: Map): string[] {
  const layers = map.getStyle()?.layers ?? [];
  for (const layer of layers) {
    if (layer.type !== "symbol") continue;
    const font = layer.layout?.["text-font"];
    if (Array.isArray(font) && font.length > 0) {
      return font as string[];
    }
  }
  return ["Open Sans Regular", "Arial Unicode MS Regular"];
}

function opacityExpr(
  base: number | ExpressionSpecification,
  factor: number | ExpressionSpecification,
): ExpressionSpecification {
  const a: ExpressionSpecification =
    typeof base === "number" ? ["literal", base] : base;
  const b: ExpressionSpecification =
    typeof factor === "number" ? ["literal", factor] : factor;
  return ["*", a, b];
}

function stationLabelOpacityExpr(
  focusRouteId: string | null,
  selectedNodeId: string | null,
): number | ExpressionSpecification {
  const focus = stationOpacityExpr(focusRouteId);
  if (!selectedNodeId) return focus;
  return opacityExpr(focus, stationHideWhenSelectedExpr(selectedNodeId));
}

/** MapLibre: zoom은 text-opacity 최상위 interpolate/step에만 허용 */
function majorLabelOpacityExpr(
  focusRouteId: string | null,
  selectedNodeId: string | null,
): number | ExpressionSpecification {
  if (focusRouteId || selectedNodeId) {
    return stationLabelOpacityExpr(focusRouteId, selectedNodeId);
  }
  return majorLabelZoomOpacityExpr;
}

function stopLabelOpacityExpr(
  focusRouteId: string | null,
  selectedNodeId: string | null,
): number | ExpressionSpecification {
  if (focusRouteId || selectedNodeId) {
    return stationLabelOpacityExpr(focusRouteId, selectedNodeId);
  }
  return stopLabelZoomOpacityExpr;
}

/** 역 점 불투명도 — 줌과 분리 (노선 강조·선택만) */
function stationMarkerOpacityPaintExpr(
  focusRouteId: string | null,
  selectedNodeId: string | null,
): number | ExpressionSpecification {
  const focus = stationOpacityExpr(focusRouteId);
  if (!selectedNodeId) return focus;
  return opacityExpr(focus, stationHideWhenSelectedExpr(selectedNodeId));
}

function removeLegacyMarkerLayers(map: Map) {
  for (const id of [
    "rail-station-halo",
    "rail-station-dot",
    LAYER_STATION_HIT,
  ]) {
    if (map.getLayer(id)) map.removeLayer(id);
  }
}

function ensureStationMarkerLayers(
  map: Map,
  focusRouteId: string | null,
  selectedNodeId: string | null,
) {
  removeLegacyMarkerLayers(map);
  const markerOpacity = stationMarkerOpacityPaintExpr(
    focusRouteId,
    selectedNodeId,
  );

  for (const { kind, halo, dot, minZoom } of STATION_MARKER_BY_KIND) {
    const haloId = stationMarkerHaloLayerId(kind);
    const dotId = stationMarkerDotLayerId(kind);
    const filter: ExpressionSpecification = ["==", ["get", "kind"], kind];
    const z = minZoom;
    const hitId = stationHitLayerId(kind);

    if (!map.getLayer(haloId)) {
      map.addLayer({
        id: haloId,
        type: "circle",
        source: SOURCE_STATIONS,
        minzoom: z,
        filter,
        paint: {
          "circle-radius": markerRadiusExpr(halo, selectedNodeId),
          "circle-color": "#ffffff",
          "circle-stroke-color": "#1B2430",
          "circle-stroke-width": 1.25,
          "circle-opacity": markerOpacity,
          "circle-stroke-opacity": markerOpacity,
        },
      });
    }

    if (!map.getLayer(dotId)) {
      map.addLayer({
        id: dotId,
        type: "circle",
        source: SOURCE_STATIONS,
        minzoom: z,
        filter,
        paint: {
          "circle-radius": markerRadiusExpr(dot, selectedNodeId),
          "circle-color": "#1B2430",
          "circle-opacity": markerOpacity,
        },
      });
    }

    if (!map.getLayer(hitId)) {
      map.addLayer({
        id: hitId,
        type: "circle",
        source: SOURCE_STATIONS,
        minzoom: z,
        filter,
        paint: {
          "circle-radius": STATION_HIT_RADIUS,
          "circle-color": "#000000",
          "circle-opacity": 0,
        },
      });
    }

    map.setLayerZoomRange(haloId, z, 24);
    map.setLayerZoomRange(dotId, z, 24);
    map.setLayerZoomRange(hitId, z, 24);
  }
}

function applyStationMarkerPaint(
  map: Map,
  focusRouteId: string | null,
  selectedNodeId: string | null,
) {
  const markerOpacity = stationMarkerOpacityPaintExpr(
    focusRouteId,
    selectedNodeId,
  );

  for (const { kind, halo, dot, minZoom } of STATION_MARKER_BY_KIND) {
    const haloId = stationMarkerHaloLayerId(kind);
    const dotId = stationMarkerDotLayerId(kind);
    const z = minZoom;
    const hitId = stationHitLayerId(kind);

    if (map.getLayer(haloId)) {
      map.setLayerZoomRange(haloId, z, 24);
      map.setPaintProperty(
        haloId,
        "circle-radius",
        markerRadiusExpr(halo, selectedNodeId),
      );
      map.setPaintProperty(haloId, "circle-opacity", markerOpacity);
      map.setPaintProperty(haloId, "circle-stroke-opacity", markerOpacity);
    }
    if (map.getLayer(dotId)) {
      map.setLayerZoomRange(dotId, z, 24);
      map.setPaintProperty(
        dotId,
        "circle-radius",
        markerRadiusExpr(dot, selectedNodeId),
      );
      map.setPaintProperty(dotId, "circle-opacity", markerOpacity);
    }
    if (map.getLayer(hitId)) {
      map.setLayerZoomRange(hitId, z, 24);
    }
  }
}

export const SOURCE_BACKDROP = "korea-rail-backdrop";
export const LAYER_BACKDROP = "korea-rail-backdrop-line";

export function routeMatch(routeId: string): ExpressionSpecification {
  return ["==", ["get", "routeId"], routeId];
}

export function routeOpacityExpr(
  focusRouteId: string | null,
): number | ExpressionSpecification {
  if (!focusRouteId) {
    return [
      "case",
      ["==", ["get", "routeStatus"], "under-construction"],
      0.72,
      0.94,
    ];
  }
  return [
    "case",
    routeMatch(focusRouteId),
    1,
    ["==", ["get", "routeStatus"], "under-construction"],
    0.08,
    0.12,
  ];
}

const routeDashExpr: ExpressionSpecification = [
  "case",
  ["==", ["get", "routeStatus"], "under-construction"],
  ["literal", [2, 1.5]],
  ["literal", [1, 0]],
];

/** 노선 선 두께 — zoom·노선 공통 (zoom 10 기준 3.8px) */
const lineWidthExpr: ExpressionSpecification = [
  "interpolate",
  ["linear"],
  ["zoom"],
  5.5,
  1.2,
  8,
  2.6,
  10,
  3.8,
  14,
  5.5,
];

const casingWidthExpr: ExpressionSpecification = [
  "interpolate",
  ["linear"],
  ["zoom"],
  5.5,
  1.2 * (9 / 3.8),
  8,
  2.6 * (9 / 3.8),
  10,
  9,
  14,
  5.5 * (9 / 3.8),
];

function applyRouteLineWidth(map: Map) {
  if (map.getLayer(LAYER_ROUTE_CASING)) {
    map.setPaintProperty(LAYER_ROUTE_CASING, "line-width", casingWidthExpr);
  }
  if (map.getLayer(LAYER_ROUTE_LINE)) {
    map.setPaintProperty(LAYER_ROUTE_LINE, "line-width", lineWidthExpr);
  }
}

export function stationOpacityExpr(
  focusRouteId: string | null,
): number | ExpressionSpecification {
  if (!focusRouteId) {
    return ["case", ["==", ["get", "onNetwork"], true], 1, 0.55];
  }
  return ["case", ["==", ["get", "onFocus"], true], 1, 0.18];
}

function stationHideWhenSelectedExpr(
  selectedNodeId: string | null,
): number | ExpressionSpecification {
  if (!selectedNodeId) return 1;
  return ["case", ["==", ["get", "nodeId"], selectedNodeId], 0, 1];
}

function resolveBeforeLayerId(map: Map, beforeLayerId?: string): string | undefined {
  if (beforeLayerId && map.getLayer(beforeLayerId)) return beforeLayerId;
  return undefined;
}

function addBackdropLayer(
  map: Map,
  data: GeoJSON.FeatureCollection | GeoJSON.Feature,
  beforeLayerId?: string,
) {
  if (map.getSource(SOURCE_BACKDROP)) {
    (map.getSource(SOURCE_BACKDROP) as GeoJSONSource).setData(data);
    return;
  }
  map.addSource(SOURCE_BACKDROP, { type: "geojson", data });
  map.addLayer(
    {
      id: LAYER_BACKDROP,
      type: "line",
      source: SOURCE_BACKDROP,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#A0C0E8",
        "line-width": 1,
        "line-opacity": 0.42,
      },
    },
    resolveBeforeLayerId(map, beforeLayerId),
  );
}

async function fetchRailGeoJson(
  url: string,
): Promise<GeoJSON.FeatureCollection | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = (await res.json()) as GeoJSON.FeatureCollection;
    if (!data.features?.length) return null;
    return data;
  } catch {
    return null;
  }
}

/** 국토지리정보원 철도중심선이 있으면 그 전국 선로만 깐다. 없으면 OSM, 둘 다 없으면 역 직결. */
export async function loadOsmRailBackdrop(
  map: Map,
  beforeLayerId: string = LAYER_ROUTE_CASING,
): Promise<boolean> {
  const centerline = await fetchRailGeoJson(
    "/data/korea-rail-centerline.geojson",
  );
  const centerlineSource = (
    centerline as { meta?: { source?: string } } | null
  )?.meta?.source;
  const osm = await fetchRailGeoJson("/data/korea-rail-backdrop.geojson");

  if (centerline?.features?.length && centerlineSource === "ngii-rail-centerline") {
    addBackdropLayer(map, centerline, beforeLayerId);
    return true;
  }

  if (centerline?.features?.length) {
    const merged: GeoJSON.FeatureCollection = {
      type: "FeatureCollection",
      features: [...centerline.features],
    };
    if (osm?.features?.length) {
      merged.features.push(
        ...osm.features.map((f) => ({
          ...f,
          properties: {
            ...f.properties,
            source:
              (f.properties as { source?: string } | null)?.source ?? "osm",
          },
        })),
      );
    }
    addBackdropLayer(map, merged, beforeLayerId);
    return true;
  }

  if (osm?.features?.length) {
    addBackdropLayer(map, osm, beforeLayerId);
    return true;
  }

  addBackdropLayer(map, buildNetworkBackdropCollection(), beforeLayerId);
  return true;
}

/** 예전 단일 레이어(id: rail-station-label)만 제거 — 현재 소역 레이어와 id 충돌 방지 */
function removeLegacyStationLabelLayers(map: Map) {
  if (map.getLayer("rail-station-label")) {
    map.removeLayer("rail-station-label");
  }
}

function applyStationLabelPaint(
  map: Map,
  focusRouteId: string | null,
  selectedNodeId: string | null,
) {
  const layerUpdates: Array<{
    id: string;
    opacity: number | ExpressionSpecification;
  }> = [
    {
      id: LAYER_STATION_LABEL_TERMINAL,
      opacity: stationLabelOpacityExpr(focusRouteId, selectedNodeId),
    },
    {
      id: LAYER_STATION_LABEL_MAJOR,
      opacity: majorLabelOpacityExpr(focusRouteId, selectedNodeId),
    },
    {
      id: LAYER_STATION_LABEL_STOP,
      opacity: stopLabelOpacityExpr(focusRouteId, selectedNodeId),
    },
  ];

  const textFont = basemapTextFont(map);
  for (const { id, opacity } of layerUpdates) {
    if (!map.getLayer(id)) continue;
    map.setLayoutProperty(id, "text-font", textFont);
    map.setPaintProperty(id, "text-opacity", opacity);
  }
}

export function addOrUpdateRailSources(
  map: Map,
  focusRouteId: string | null,
  routeFilter: RouteCollectionFilter = {},
) {
  const routes = buildRouteCollection(focusRouteId, routeFilter);
  const stations = buildStationCollection(focusRouteId);

  if (map.getSource(SOURCE_ROUTES)) {
    (map.getSource(SOURCE_ROUTES) as GeoJSONSource).setData(routes);
  } else {
    map.addSource(SOURCE_ROUTES, { type: "geojson", data: routes });
  }

  if (map.getSource(SOURCE_STATIONS)) {
    (map.getSource(SOURCE_STATIONS) as GeoJSONSource).setData(stations);
  } else {
    map.addSource(SOURCE_STATIONS, { type: "geojson", data: stations });
  }
}

export function ensureRailLayers(
  map: Map,
  focusRouteId: string | null,
  routeFilter: RouteCollectionFilter = {},
  selectedNodeId: string | null = null,
) {
  addOrUpdateRailSources(map, focusRouteId, routeFilter);

  if (!map.getLayer(LAYER_ROUTE_CASING)) {
    map.addLayer({
      id: LAYER_ROUTE_CASING,
      type: "line",
      source: SOURCE_ROUTES,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#ffffff",
        "line-width": casingWidthExpr,
        "line-opacity": focusRouteId ? 0.55 : 0.38,
      },
    });
  }

  if (!map.getLayer(LAYER_ROUTE_LINE)) {
    map.addLayer({
      id: LAYER_ROUTE_LINE,
      type: "line",
      source: SOURCE_ROUTES,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": ["get", "color"],
        "line-width": lineWidthExpr,
        "line-opacity": routeOpacityExpr(focusRouteId),
        "line-dasharray": routeDashExpr,
      },
    });
  }

  ensureStationMarkerLayers(map, focusRouteId, selectedNodeId);

  removeLegacyStationLabelLayers(map);
  const textFont = basemapTextFont(map);

  if (!map.getLayer(LAYER_STATION_LABEL_TERMINAL)) {
    map.addLayer({
      id: LAYER_STATION_LABEL_TERMINAL,
      type: "symbol",
      source: SOURCE_STATIONS,
      filter: ["==", ["get", "kind"], "terminal"],
      layout: {
        "text-field": ["get", "name"],
        "text-font": textFont,
        "text-size": ["interpolate", ["linear"], ["zoom"], 5.5, 11, 10, 12],
        "text-offset": [0, -1.15],
        "text-anchor": "bottom",
        "text-allow-overlap": true,
        "text-ignore-placement": false,
      },
      paint: {
        "text-color": "#111827",
        "text-halo-color": "#ffffff",
        "text-halo-width": 1.6,
        "text-opacity": stationLabelOpacityExpr(focusRouteId, selectedNodeId),
      },
    });
  }

  if (!map.getLayer(LAYER_STATION_LABEL_MAJOR)) {
    map.addLayer({
      id: LAYER_STATION_LABEL_MAJOR,
      type: "symbol",
      source: SOURCE_STATIONS,
      minzoom: 7.5,
      filter: ["==", ["get", "kind"], "major"],
      layout: {
        "text-field": ["get", "name"],
        "text-font": textFont,
        "text-size": ["interpolate", ["linear"], ["zoom"], 7.5, 9, 11, 11],
        "text-offset": [0, -1.1],
        "text-anchor": "bottom",
        "text-allow-overlap": false,
        "text-ignore-placement": false,
      },
      paint: {
        "text-color": "#111827",
        "text-halo-color": "#ffffff",
        "text-halo-width": 1.5,
        "text-opacity": majorLabelOpacityExpr(focusRouteId, selectedNodeId),
      },
    });
  }

  if (!map.getLayer(LAYER_STATION_LABEL_STOP)) {
    map.addLayer({
      id: LAYER_STATION_LABEL_STOP,
      type: "symbol",
      source: SOURCE_STATIONS,
      minzoom: 9,
      filter: ["==", ["get", "kind"], "stop"],
      layout: {
        "text-field": ["get", "name"],
        "text-font": textFont,
        "text-size": ["interpolate", ["linear"], ["zoom"], 9, 9, 12, 10],
        "text-offset": [0, -1],
        "text-anchor": "bottom",
        "text-allow-overlap": false,
        "text-ignore-placement": false,
      },
      paint: {
        "text-color": "#475569",
        "text-halo-color": "#ffffff",
        "text-halo-width": 1.2,
        "text-opacity": stopLabelOpacityExpr(focusRouteId, selectedNodeId),
      },
    });
  }

  if (!map.getLayer(LAYER_STATION_SELECTED_RING)) {
    map.addLayer({
      id: LAYER_STATION_SELECTED_RING,
      type: "circle",
      source: SOURCE_STATIONS,
      paint: {
        "circle-radius": 18,
        "circle-color": "#004898",
        "circle-opacity": 0.12,
        "circle-stroke-width": 2,
        "circle-stroke-color": "#004898",
        "circle-stroke-opacity": 0.35,
      },
      filter: ["==", ["get", "nodeId"], ""],
    });
  }

  applyRouteLineWidth(map);
  applyStationLayout(map, focusRouteId, selectedNodeId);
  applyFocusPaint(map, focusRouteId);
  applySelectedStationPaint(map, selectedNodeId, focusRouteId);
  ensureJourneyLayers(map);
}

/** 역 마커 크기·스타일 (레이어가 이미 있어도 갱신) */
function applyStationLayout(
  map: Map,
  focusRouteId: string | null,
  selectedNodeId: string | null,
) {
  for (const { kind } of STATION_MARKER_BY_KIND) {
    const haloId = stationMarkerHaloLayerId(kind);
    if (map.getLayer(haloId)) {
      map.setPaintProperty(haloId, "circle-stroke-color", "#1B2430");
      map.setPaintProperty(haloId, "circle-stroke-width", 1.25);
    }
  }
  for (const hitId of STATION_HIT_LAYER_IDS) {
    if (map.getLayer(hitId)) {
      map.setPaintProperty(hitId, "circle-radius", STATION_HIT_RADIUS);
    }
  }
  applyStationMarkerPaint(map, focusRouteId, selectedNodeId);
  applyStationLabelPaint(map, focusRouteId, selectedNodeId);
}

export function applySelectedStationPaint(
  map: Map,
  selectedNodeId: string | null,
  focusRouteId: string | null,
) {
  applyStationMarkerPaint(map, focusRouteId, selectedNodeId);
  applyStationLabelPaint(map, focusRouteId, selectedNodeId);

  if (map.getLayer(LAYER_STATION_SELECTED_RING)) {
    if (selectedNodeId) {
      map.setFilter(LAYER_STATION_SELECTED_RING, [
        "==",
        ["get", "nodeId"],
        selectedNodeId,
      ]);
      const ringBase = stationOpacityExpr(focusRouteId);
      map.setPaintProperty(LAYER_STATION_SELECTED_RING, "circle-opacity", [
        "*",
        ringBase as number | ExpressionSpecification,
        0.14,
      ]);
      map.setPaintProperty(
        LAYER_STATION_SELECTED_RING,
        "circle-stroke-opacity",
        ["*", ringBase as number | ExpressionSpecification, 0.4],
      );
    } else {
      map.setFilter(LAYER_STATION_SELECTED_RING, [
        "==",
        ["get", "nodeId"],
        "",
      ]);
    }
  }
}

export function applyFocusPaint(map: Map, focusRouteId: string | null) {
  if (map.getLayer(LAYER_ROUTE_LINE)) {
    map.setPaintProperty(
      LAYER_ROUTE_LINE,
      "line-opacity",
      routeOpacityExpr(focusRouteId),
    );
  }
  if (map.getLayer(LAYER_ROUTE_CASING)) {
    map.setPaintProperty(
      LAYER_ROUTE_CASING,
      "line-opacity",
      focusRouteId ? ["case", routeMatch(focusRouteId), 0.35, 0.06] : 0.2,
    );
  }
}

function journeyRouteOpacityExpr(
  routeIds: string[],
): ExpressionSpecification {
  if (!routeIds.length) {
    const base = routeOpacityExpr(null);
    return typeof base === "number" ? ["literal", base] : base;
  }
  return [
    "case",
    ["any", ...routeIds.map((id) => routeMatch(id))],
    0.55,
    0.08,
  ];
}

function journeyCasingOpacityExpr(
  routeIds: string[],
): ExpressionSpecification {
  if (!routeIds.length) {
    return ["literal", 0.2];
  }
  return [
    "case",
    ["any", ...routeIds.map((id) => routeMatch(id))],
    0.42,
    0.06,
  ];
}

export function ensureJourneyLayers(map: Map) {
  if (!map.getSource(SOURCE_JOURNEY)) {
    map.addSource(SOURCE_JOURNEY, { type: "geojson", data: EMPTY_JOURNEY });
  }

  if (!map.getLayer(LAYER_JOURNEY_CASING)) {
    map.addLayer({
      id: LAYER_JOURNEY_CASING,
      type: "line",
      source: SOURCE_JOURNEY,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#ffffff",
        "line-width": 14,
        "line-opacity": 0.95,
      },
    });
  }

  if (!map.getLayer(LAYER_JOURNEY_LINE)) {
    map.addLayer({
      id: LAYER_JOURNEY_LINE,
      type: "line",
      source: SOURCE_JOURNEY,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#0b5bd3",
        "line-width": 7,
        "line-opacity": 1,
      },
    });
  }
}

export function updateJourneyPath(
  map: Map,
  coordinates: [number, number][] | null,
) {
  ensureJourneyLayers(map);
  const source = map.getSource(SOURCE_JOURNEY) as GeoJSONSource | undefined;
  if (!source) return;

  if (!coordinates || coordinates.length < 2) {
    source.setData(EMPTY_JOURNEY);
    if (map.getLayer(LAYER_JOURNEY_LINE)) {
      map.setLayoutProperty(LAYER_JOURNEY_LINE, "visibility", "none");
    }
    if (map.getLayer(LAYER_JOURNEY_CASING)) {
      map.setLayoutProperty(LAYER_JOURNEY_CASING, "visibility", "none");
    }
    return;
  }

  source.setData({
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: {},
        geometry: { type: "LineString", coordinates },
      },
    ],
  });
  if (map.getLayer(LAYER_JOURNEY_LINE)) {
    map.setLayoutProperty(LAYER_JOURNEY_LINE, "visibility", "visible");
  }
  if (map.getLayer(LAYER_JOURNEY_CASING)) {
    map.setLayoutProperty(LAYER_JOURNEY_CASING, "visibility", "visible");
  }
}

export function applyJourneyRouteHighlight(
  map: Map,
  focusRouteId: string | null,
  active: boolean,
  routeIds: string[],
) {
  if (!active || routeIds.length === 0) {
    applyFocusPaint(map, focusRouteId);
    return;
  }

  if (map.getLayer(LAYER_ROUTE_LINE)) {
    map.setPaintProperty(
      LAYER_ROUTE_LINE,
      "line-opacity",
      journeyRouteOpacityExpr(routeIds),
    );
  }
  if (map.getLayer(LAYER_ROUTE_CASING)) {
    map.setPaintProperty(
      LAYER_ROUTE_CASING,
      "line-opacity",
      journeyCasingOpacityExpr(routeIds),
    );
  }
}

const mapsWithBackgroundDismiss = new WeakSet<Map>();

export function bindStationInteraction(
  map: Map,
  onSelectNode: (id: string) => void,
  onClearSelection?: () => void,
) {
  const onHit = (e: MapLayerMouseEvent) => {
    const feature = e.features?.[0];
    const id = feature?.properties?.nodeId as string | undefined;
    if (id) onSelectNode(id);
  };
  for (const hitId of STATION_HIT_LAYER_IDS) {
    map.on("click", hitId, onHit);
    map.on("mouseenter", hitId, () => {
      map.getCanvas().style.cursor = "pointer";
    });
    map.on("mouseleave", hitId, () => {
      map.getCanvas().style.cursor = "";
    });
  }

  if (onClearSelection && !mapsWithBackgroundDismiss.has(map)) {
    mapsWithBackgroundDismiss.add(map);
    map.on("click", (e) => {
      const layers = STATION_HIT_LAYER_IDS.filter((id) => map.getLayer(id));
      if (layers.length === 0) return;
      const hit = map.queryRenderedFeatures(e.point, { layers });
      if (hit.length > 0) return;
      onClearSelection();
    });
  }
}