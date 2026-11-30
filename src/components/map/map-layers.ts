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
export const LAYER_STATION_LABEL = "rail-station-label";
export const SOURCE_BACKDROP = "korea-rail-backdrop";
export const LAYER_BACKDROP = "korea-rail-backdrop-line";

export function routeMatch(routeId: string): ExpressionSpecification {
  return ["==", ["get", "routeId"], routeId];
}

export function routeOpacityExpr(
  focusRouteId: string | null,
): number | ExpressionSpecification {
  if (!focusRouteId) return 0.94;
  return ["case", routeMatch(focusRouteId), 1, 0.12];
}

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
  if (!focusRouteId) return 1;
  return ["case", ["get", "onFocus"], true, 1, 0.22];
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

export async function loadOsmRailBackdrop(map: Map): Promise<boolean> {
  try {
    const res = await fetch("/data/korea-rail-backdrop.geojson");
    if (res.ok) {
      const data = await res.json();
      if (data.features?.length) {
        addBackdropLayer(map, data);
        return true;
      }
    }
  } catch {
    /* fall through */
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
      },
    });
  }

  if (!map.getLayer(LAYER_STATION_HALO)) {
    map.addLayer({
      id: LAYER_STATION_HALO,
      type: "circle",
      source: SOURCE_STATIONS,
      paint: {
        "circle-radius": 4.5,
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

  applyStationLayout(map);
  applyFocusPaint(map, focusRouteId);
}

/** 역 마커 크기·스타일 (레이어가 이미 있어도 갱신) */
function applyStationLayout(map: Map) {
  if (map.getLayer(LAYER_STATION_HALO)) {
    map.setPaintProperty(LAYER_STATION_HALO, "circle-radius", 4.5);
    map.setPaintProperty(LAYER_STATION_HALO, "circle-stroke-color", "#004898");
    map.setPaintProperty(LAYER_STATION_HALO, "circle-stroke-width", 1.25);
  }
  if (map.getLayer(LAYER_STATION_DOT)) {
    map.setPaintProperty(LAYER_STATION_DOT, "circle-radius", 1.75);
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
  map.on("click", LAYER_STATION_HALO, (e: MapLayerMouseEvent) => {
    const feature = e.features?.[0];
    const id = feature?.properties?.nodeId as string | undefined;
    if (id) onSelectNode(id);
  });
  map.on("mouseenter", LAYER_STATION_HALO, () => {
    map.getCanvas().style.cursor = "pointer";
  });
  map.on("mouseleave", LAYER_STATION_HALO, () => {
    map.getCanvas().style.cursor = "";
  });
}