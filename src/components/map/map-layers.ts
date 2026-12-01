import type {
  ExpressionSpecification,
  GeoJSONSource,
  Map,
  MapLayerMouseEvent,
} from "maplibre-gl";
import {
  buildNetworkBackdropCollection,
  buildRouteCollection,
  buildStationCollection,
} from "@/lib/geojson";

export const SOURCE_ROUTES = "rail-routes";
export const SOURCE_STATIONS = "rail-stations";
export const LAYER_ROUTE_CASING = "rail-route-casing";
export const LAYER_ROUTE_LINE = "rail-route-line";
export const LAYER_STATION_HALO = "rail-station-halo";
export const LAYER_STATION_DOT = "rail-station-dot";
/** 보이지 않는 탭/클릭 영역 (시각 halo보다 넓게) */
export const LAYER_STATION_HIT = "rail-station-hit";
export const LAYER_STATION_LABEL = "rail-station-label";
/** 선택 역 기본 점·헤일로 (핀 마커와 겹치지 않도록 숨김) */
export const LAYER_STATION_SELECTED_RING = "rail-station-selected-ring";

/** 터치 권장(~44px)에 맞춘 역 선택 히트 반경(px) */
const STATION_HIT_RADIUS = 22;

const stationHaloRadiusExpr: ExpressionSpecification = [
  "match",
  ["get", "kind"],
  "terminal",
  6.5,
  "major",
  5.5,
  4.5,
];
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

/** 코레일 노선도: 고속(적색)·복선·단선 선 두께 */
const lineWidthExpr: ExpressionSpecification = [
  "match",
  ["get", "trackClass"],
  "high-speed",
  5.5,
  "single",
  2.2,
  3.8,
];

const casingWidthExpr: ExpressionSpecification = [
  "match",
  ["get", "trackClass"],
  "high-speed",
  13,
  "single",
  5.5,
  9,
];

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

function stationHaloRadiusWithSelectedExpr(
  selectedNodeId: string | null,
): ExpressionSpecification {
  if (!selectedNodeId) return stationHaloRadiusExpr;
  return [
    "case",
    ["==", ["get", "nodeId"], selectedNodeId],
  0,
    stationHaloRadiusExpr,
  ];
}

function addBackdropLayer(
  map: Map,
  data: GeoJSON.FeatureCollection | GeoJSON.Feature,
) {
  if (map.getSource(SOURCE_BACKDROP)) {
    (map.getSource(SOURCE_BACKDROP) as GeoJSONSource).setData(data);
    return;
  }
  map.addSource(SOURCE_BACKDROP, { type: "geojson", data });
  map.addLayer({
    id: LAYER_BACKDROP,
    type: "line",
    source: SOURCE_BACKDROP,
    layout: { "line-cap": "round", "line-join": "round" },
    paint: {
      "line-color": "#A0C0E8",
      "line-width": 1,
      "line-opacity": 0.42,
    },
  });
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

/** VWorld 철도중심선 우선, 없으면 OSM, 둘 다 없으면 역 직결 백드롭 */
export async function loadOsmRailBackdrop(map: Map): Promise<boolean> {
  const centerline = await fetchRailGeoJson("/data/korea-rail-centerline.geojson");
  const osm = await fetchRailGeoJson("/data/korea-rail-backdrop.geojson");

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
    addBackdropLayer(map, merged);
    return true;
  }

  if (osm?.features?.length) {
    addBackdropLayer(map, osm);
    return true;
  }

  addBackdropLayer(map, buildNetworkBackdropCollection());
  return true;
}

export function addOrUpdateRailSources(
  map: Map,
  focusRouteId: string | null,
  includeConventional = true,
) {
  const routes = buildRouteCollection(focusRouteId, { includeConventional });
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
  includeConventional = true,
  selectedNodeId: string | null = null,
) {
  addOrUpdateRailSources(map, focusRouteId, includeConventional);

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

  if (!map.getLayer(LAYER_STATION_HALO)) {
    map.addLayer({
      id: LAYER_STATION_HALO,
      type: "circle",
      source: SOURCE_STATIONS,
      paint: {
        "circle-radius": stationHaloRadiusExpr,
        "circle-color": "#ffffff",
        "circle-stroke-color": "#004898",
        "circle-stroke-width": 1.25,
        "circle-opacity": stationOpacityExpr(focusRouteId),
      },
    });
  }

  if (!map.getLayer(LAYER_STATION_DOT)) {
    map.addLayer({
      id: LAYER_STATION_DOT,
      type: "circle",
      source: SOURCE_STATIONS,
      paint: {
        "circle-radius": 1.75,
        "circle-color": "#1a1a1a",
        "circle-opacity": stationOpacityExpr(focusRouteId),
      },
    });
  }

  if (!map.getLayer(LAYER_STATION_LABEL)) {
    map.addLayer({
      id: LAYER_STATION_LABEL,
      type: "symbol",
      source: SOURCE_STATIONS,
      layout: {
        "text-field": ["get", "name"],
        "text-size": 11,
        "text-offset": [0, -1.1],
        "text-anchor": "bottom",
      },
      filter: [
        "any",
        ["==", ["get", "kind"], "terminal"],
        ["==", ["get", "kind"], "major"],
      ],
      paint: {
        "text-color": "#111827",
        "text-halo-color": "#ffffff",
        "text-halo-width": 1.5,
        "text-opacity": stationOpacityExpr(focusRouteId),
      },
    });
  }

  if (!map.getLayer("rail-station-label-stop")) {
    map.addLayer({
      id: "rail-station-label-stop",
      type: "symbol",
      source: SOURCE_STATIONS,
      minzoom: 10,
      layout: {
        "text-field": ["get", "name"],
        "text-size": 10,
        "text-offset": [0, -1],
        "text-anchor": "bottom",
      },
      filter: ["==", ["get", "kind"], "stop"],
      paint: {
        "text-color": "#475569",
        "text-halo-color": "#ffffff",
        "text-halo-width": 1.2,
        "text-opacity": stationOpacityExpr(focusRouteId),
      },
    });
  }

  if (!map.getLayer(LAYER_STATION_HIT)) {
    map.addLayer({
      id: LAYER_STATION_HIT,
      type: "circle",
      source: SOURCE_STATIONS,
      paint: {
        "circle-radius": STATION_HIT_RADIUS,
        "circle-color": "#000000",
        "circle-opacity": 0,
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

  applyStationLayout(map);
  applyFocusPaint(map, focusRouteId);
  applySelectedStationPaint(map, selectedNodeId, focusRouteId);
}

/** 역 마커 크기·스타일 (레이어가 이미 있어도 갱신) */
function applyStationLayout(map: Map) {
  if (map.getLayer(LAYER_STATION_HALO)) {
    map.setPaintProperty(LAYER_STATION_HALO, "circle-radius", stationHaloRadiusExpr);
    map.setPaintProperty(LAYER_STATION_HALO, "circle-stroke-color", "#004898");
    map.setPaintProperty(LAYER_STATION_HALO, "circle-stroke-width", 1.25);
  }
  if (map.getLayer(LAYER_STATION_DOT)) {
    map.setPaintProperty(LAYER_STATION_DOT, "circle-radius", 1.75);
  }
  if (map.getLayer(LAYER_STATION_HIT)) {
    map.setPaintProperty(LAYER_STATION_HIT, "circle-radius", STATION_HIT_RADIUS);
  }
}

export function applySelectedStationPaint(
  map: Map,
  selectedNodeId: string | null,
  focusRouteId: string | null,
) {
  const focusOpacity = stationOpacityExpr(focusRouteId);
  const hideSelected = stationHideWhenSelectedExpr(selectedNodeId);
  const haloOpacity: ExpressionSpecification = [
    "*",
    focusOpacity as number | ExpressionSpecification,
    hideSelected as number | ExpressionSpecification,
  ];
  const dotOpacity: ExpressionSpecification = [
    "*",
    focusOpacity as number | ExpressionSpecification,
    hideSelected as number | ExpressionSpecification,
  ];

  if (map.getLayer(LAYER_STATION_HALO)) {
    map.setPaintProperty(
      LAYER_STATION_HALO,
      "circle-radius",
      stationHaloRadiusWithSelectedExpr(selectedNodeId),
    );
    map.setPaintProperty(LAYER_STATION_HALO, "circle-opacity", haloOpacity);
  }
  if (map.getLayer(LAYER_STATION_DOT)) {
    map.setPaintProperty(LAYER_STATION_DOT, "circle-opacity", dotOpacity);
  }
  if (map.getLayer(LAYER_STATION_LABEL)) {
    map.setPaintProperty(LAYER_STATION_LABEL, "text-opacity", haloOpacity);
  }
  if (map.getLayer("rail-station-label-stop")) {
    map.setPaintProperty("rail-station-label-stop", "text-opacity", haloOpacity);
  }

  if (map.getLayer(LAYER_STATION_SELECTED_RING)) {
    if (selectedNodeId) {
      map.setFilter(LAYER_STATION_SELECTED_RING, [
        "==",
        ["get", "nodeId"],
        selectedNodeId,
      ]);
      map.setPaintProperty(LAYER_STATION_SELECTED_RING, "circle-opacity", [
        "*",
        focusOpacity as number | ExpressionSpecification,
        0.14,
      ]);
      map.setPaintProperty(
        LAYER_STATION_SELECTED_RING,
        "circle-stroke-opacity",
        ["*", focusOpacity as number | ExpressionSpecification, 0.4],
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
  const stationOpacity = stationOpacityExpr(focusRouteId);
  if (map.getLayer(LAYER_STATION_HALO)) {
    map.setPaintProperty(LAYER_STATION_HALO, "circle-opacity", stationOpacity);
  }
  if (map.getLayer(LAYER_STATION_DOT)) {
    map.setPaintProperty(LAYER_STATION_DOT, "circle-opacity", stationOpacity);
  }
  if (map.getLayer(LAYER_STATION_LABEL)) {
    map.setPaintProperty(LAYER_STATION_LABEL, "text-opacity", stationOpacity);
  }
  if (map.getLayer("rail-station-label-stop")) {
    map.setPaintProperty(
      "rail-station-label-stop",
      "text-opacity",
      stationOpacity,
    );
  }
}

export function bindStationInteraction(
  map: Map,
  onSelectNode: (id: string) => void,
) {
  const onHit = (e: MapLayerMouseEvent) => {
    const feature = e.features?.[0];
    const id = feature?.properties?.nodeId as string | undefined;
    if (id) onSelectNode(id);
  };
  map.on("click", LAYER_STATION_HIT, onHit);
  map.on("mouseenter", LAYER_STATION_HIT, () => {
    map.getCanvas().style.cursor = "pointer";
  });
  map.on("mouseleave", LAYER_STATION_HIT, () => {
    map.getCanvas().style.cursor = "";
  });
}