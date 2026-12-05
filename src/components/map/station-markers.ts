import { Marker, type FilterSpecification, type Map } from "maplibre-gl";

const IMAGES = [
  "station-hub",
  "station-major",
  "station-minor",
  "station-pass",
  "station-construction",
] as const;

export const STATION_ICON_LAYERS = [
  { id: "rail-station-icon-terminal", kind: "terminal" },
  { id: "rail-station-icon-major", kind: "major" },
  { id: "rail-station-icon-stop", kind: "stop" },
] as const;

export const STATION_ICON_LAYER_IDS = STATION_ICON_LAYERS.map((l) => l.id);

/** @deprecated STATION_ICON_LAYERS 사용 */
export const LAYER_STATION_ICON = STATION_ICON_LAYERS[0].id;
export const LAYER_STATION_PASS = "rail-station-pass";

/** map.on("load") / style.load 직후, 역 레이어 추가 전에 호출 */
export async function loadMarkerImages(map: Map) {
  await Promise.all(
    IMAGES.map(async (name) => {
      if (map.hasImage(name)) return;
      const { data } = await map.loadImage(`/markers/${name}.png`);
      map.addImage(name, data, { pixelRatio: 2 });
    }),
  );
}

/** 선택한 열차/노선의 정차·경유 역. null 이면 해제 */
export function setRouteStops(
  map: Map,
  stops: { id: string; kind: "stop" | "pass" }[] | null,
) {
  const pass = stops?.filter((s) => s.kind === "pass").map((s) => s.id) ?? [];
  for (const { id, kind } of STATION_ICON_LAYERS) {
    if (!map.getLayer(id)) continue;
    const kindFilter: FilterSpecification = ["==", ["get", "kind"], kind];
    if (pass.length) {
      map.setFilter(id, [
        "all",
        kindFilter,
        ["!", ["in", ["get", "nodeId"], ["literal", pass]]],
      ]);
    } else {
      map.setFilter(id, kindFilter);
    }
  }
  map.setFilter(LAYER_STATION_PASS, [
    "in",
    ["get", "nodeId"],
    ["literal", pass],
  ]);
}

export function stationAtPoint(
  map: Map,
  point: { x: number; y: number },
) {
  const r = 12;
  const bbox: [[number, number], [number, number]] = [
    [point.x - r, point.y - r],
    [point.x + r, point.y + r],
  ];
  const layers = [...STATION_ICON_LAYER_IDS, LAYER_STATION_PASS].filter((id) =>
    map.getLayer(id),
  );
  return map.queryRenderedFeatures(bbox, { layers })[0];
}

type PinKind = "selected" | "start" | "end";

export function createPin(kind: PinKind, lngLat: [number, number]) {
  const el = document.createElement("img");
  el.src = `/markers/pin-${kind}.png`;
  el.width = 40;
  el.height = 54;
  el.alt = "";
  el.draggable = false;
  return new Marker({ element: el, anchor: "bottom" }).setLngLat(lngLat);
}

export function createUserMarker(lngLat: [number, number]) {
  const el = document.createElement("img");
  el.src = "/markers/user-location.png";
  el.width = 28;
  el.height = 28;
  el.alt = "";
  el.draggable = false;
  return new Marker({ element: el, anchor: "center" }).setLngLat(lngLat);
}