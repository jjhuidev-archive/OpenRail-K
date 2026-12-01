import type { ExpressionSpecification, Map } from "maplibre-gl";

/** Carto 베이스맵: OSM 한글 우선, 없으면 기본 name, 마지막으로 영문 */
export const KOREAN_BASEMAP_TEXT_FIELD: ExpressionSpecification = [
  "coalesce",
  ["get", "name:ko"],
  ["get", "name"],
  ["get", "name:en"],
];

const CARTO_LABEL_LAYER = /^(place_|watername_|waterway_label|roadname_|poi_)/;

function shouldUseKoreanLabels(layerId: string, textField: unknown): boolean {
  if (layerId.startsWith("rail-")) return false;
  const serialized = JSON.stringify(textField);
  if (serialized.includes("name:en")) return true;
  return CARTO_LABEL_LAYER.test(layerId);
}

/** Carto Voyager/Dark Matter의 `name:en` 우선 지명을 한글 우선으로 바꿉니다. */
export function applyKoreanBasemapLabels(map: Map): void {
  const layers = map.getStyle()?.layers;
  if (!layers) return;

  for (const layer of layers) {
    if (layer.type !== "symbol" || !layer.id) continue;
    const textField = layer.layout?.["text-field"];
    if (textField == null || !shouldUseKoreanLabels(layer.id, textField)) {
      continue;
    }
    try {
      map.setLayoutProperty(layer.id, "text-field", KOREAN_BASEMAP_TEXT_FIELD);
    } catch {
      // 스타일 전환 직후 등 일시적 실패는 무시
    }
  }
}