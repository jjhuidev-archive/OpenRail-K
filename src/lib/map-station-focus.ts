import type { Map as MapLibreMap } from "maplibre-gl";
import { nodeLngLat } from "@/lib/geojson";
import type { MapNode } from "@/types/rail";

/** 하단 역 정보 카드 높이를 고려한 앵커 화면 좌표 */
function stationAnchorScreenPoint(map: MapLibreMap): [number, number] {
  const el = map.getContainer();
  const w = el.clientWidth;
  const h = el.clientHeight;
  const bottomReserve = Math.min(200, Math.max(96, h * 0.22));
  return [w / 2, h / 2 - bottomReserve * 0.3];
}

/** 지도 점·핀·역 클릭과 동일한 좌표로 카메라 이동 (핀 화면 위치 고정) */
export function easeMapToStation(
  map: MapLibreMap,
  node: MapNode,
  nodes: Map<string, MapNode>,
): void {
  const [lng, lat] = nodeLngLat(node, nodes);
  const zoom = Math.max(map.getZoom(), 9);
  const anchorScreenPoint = stationAnchorScreenPoint(map);

  const camera = map.calculateAnchoredCameraOptions({
    anchorLocation: [lng, lat],
    anchorScreenPoint,
    zoom,
  });

  if (camera?.center) {
    map.easeTo({
      ...camera,
      pitch: 0,
      bearing: 0,
      roll: 0,
      duration: 400,
      essential: true,
    });
    return;
  }

  map.easeTo({
    center: [lng, lat],
    zoom,
    pitch: 0,
    bearing: 0,
    roll: 0,
    duration: 400,
    essential: true,
  });
}

/** 출발·도착 역이 함께 보이도록 */
export function fitMapToJourney(
  map: MapLibreMap,
  a: MapNode,
  b: MapNode,
  nodes: Map<string, MapNode>,
): void {
  const [lng1, lat1] = nodeLngLat(a, nodes);
  const [lng2, lat2] = nodeLngLat(b, nodes);
  const sw: [number, number] = [Math.min(lng1, lng2), Math.min(lat1, lat2)];
  const ne: [number, number] = [Math.max(lng1, lng2), Math.max(lat1, lat2)];
  map.fitBounds([sw, ne], {
    padding: { top: 80, bottom: 120, left: 48, right: 48 },
    maxZoom: 9,
    duration: 500,
    pitch: 0,
    bearing: 0,
  });
}