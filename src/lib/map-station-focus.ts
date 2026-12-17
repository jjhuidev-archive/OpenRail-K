import type { Map as MapLibreMap } from "maplibre-gl";
import { nodeLngLat } from "@/lib/geojson";
import type { MapNode } from "@/types/rail";

export type EaseMapToStationOptions = {
  /** 모바일 하단 시트 — 마커를 남은 지도 영역의 중앙에 */
  mobileBottomSheet?: boolean;
};

const MOBILE_SHEET_HEIGHT_CSS = "min(58dvh, 28rem)";

function parseCssLengthPx(raw: string, viewportH: number): number | null {
  const v = raw.trim();
  if (!v) return null;
  if (v.endsWith("px")) {
    const n = Number.parseFloat(v);
    return Number.isFinite(n) ? n : null;
  }
  if (v.endsWith("rem")) {
    const n = Number.parseFloat(v);
    const root =
      typeof document !== "undefined"
        ? Number.parseFloat(getComputedStyle(document.documentElement).fontSize) ||
          16
        : 16;
    return Number.isFinite(n) ? n * root : null;
  }
  if (v.endsWith("dvh") || v.endsWith("vh")) {
    const n = Number.parseFloat(v);
    return Number.isFinite(n) ? (viewportH * n) / 100 : null;
  }
  return null;
}

/** globals.css `.map-mobile-layer` 높이와 동일한 추정값 */
export function estimateMobileSheetHeightPx(viewportH: number): number {
  const fromDvh = (viewportH * 58) / 100;
  const root =
    typeof document !== "undefined"
      ? Number.parseFloat(getComputedStyle(document.documentElement).fontSize) ||
        16
      : 16;
  const fromRem = 28 * root;
  const h58 = Math.min(fromDvh, fromRem);
  const maxH = viewportH - 6.5 * root;
  const minH = Math.min((viewportH * 42) / 100, 20 * root);
  const clamped = Math.min(h58, Number.isFinite(maxH) ? maxH : h58);
  return Math.max(minH, clamped);
}

/** 지도 컨테이너 하단에서 시트가 가리는 픽셀 높이 */
function readMobileSheetOverlapPx(mapEl: HTMLElement): number {
  const mapH = mapEl.clientHeight;
  if (mapH <= 0) return 0;

  if (typeof document === "undefined") {
    return estimateMobileSheetHeightPx(mapH);
  }

  const mapRect = mapEl.getBoundingClientRect();
  const layer = document.querySelector(".map-mobile-layer");
  if (layer) {
    const layerRect = layer.getBoundingClientRect();
    const overlap = mapRect.bottom - layerRect.top;
    if (overlap > 0) return Math.min(overlap, mapH);
  }

  const main = document.querySelector("main");
  const offsetVar = main?.style.getPropertyValue("--map-sheet-offset");
  if (offsetVar?.trim() === MOBILE_SHEET_HEIGHT_CSS) {
    return estimateMobileSheetHeightPx(mapH);
  }
  const parsed = offsetVar ? parseCssLengthPx(offsetVar, mapH) : null;
  if (parsed != null && parsed > 0) return Math.min(parsed, mapH);

  return estimateMobileSheetHeightPx(mapH);
}

/** 하단 역 정보 카드·시트 높이를 고려한 앵커 화면 좌표 */
function stationAnchorScreenPoint(
  map: MapLibreMap,
  options?: EaseMapToStationOptions,
): [number, number] {
  const el = map.getContainer();
  const w = el.clientWidth;
  const h = el.clientHeight;

  if (options?.mobileBottomSheet) {
    const sheetOverlap = readMobileSheetOverlapPx(el);
    const visibleH = Math.max(h - sheetOverlap, h * 0.25);
    const topChrome =
      typeof document !== "undefined"
        ? document.querySelector("[data-map-mobile-top-chrome]")
        : null;
    const topInset = topChrome
      ? Math.min(topChrome.getBoundingClientRect().height, h * 0.22)
      : 0;
    const gapAboveSheet = Math.max(44, Math.min(80, visibleH * 0.14));
    const anchorY = h - sheetOverlap - gapAboveSheet;
    const minY = topInset + 36;
    const maxY = h - sheetOverlap - 28;
    return [w / 2, Math.min(Math.max(anchorY, minY), Math.max(minY, maxY))];
  }

  const bottomReserve = Math.min(200, Math.max(96, h * 0.22));
  return [w / 2, h / 2 - bottomReserve * 0.3];
}

/** 지도 점·핀·역 클릭과 동일한 좌표로 카메라 이동 (핀 화면 위치 고정) */
export function easeMapToStation(
  map: MapLibreMap,
  node: MapNode,
  nodes: Map<string, MapNode>,
  options?: EaseMapToStationOptions,
): void {
  const [lng, lat] = nodeLngLat(node, nodes);
  const zoom = Math.max(map.getZoom(), 9);
  const anchorScreenPoint = stationAnchorScreenPoint(map, options);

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