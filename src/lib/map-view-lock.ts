import type { Map as MapLibreMap } from "maplibre-gl";

function northUpCamera(map: MapLibreMap): void {
  if (map.getPitch() !== 0) map.setPitch(0);
  if (map.getBearing() !== 0) map.setBearing(0);
  if (map.getRoll() !== 0) map.setRoll(0);
}

/** 퍼스pective·회전 제스처 비활성 — 북쪽 위 2D 노선도 고정 */
export function lockMapView2D(map: MapLibreMap): void {
  map.setMaxPitch(0);
  northUpCamera(map);
  map.dragRotate.disable();
  map.touchPitch.disable();
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();
}

/** 제스처/애니메이션 후에도 동서남북(북쪽 위) 유지 */
export function bindNorthUpEnforcer(map: MapLibreMap): () => void {
  const enforce = () => {
    northUpCamera(map);
  };
  map.on("rotate", enforce);
  map.on("pitch", enforce);
  map.on("roll", enforce);
  map.on("moveend", enforce);
  return () => {
    map.off("rotate", enforce);
    map.off("pitch", enforce);
    map.off("roll", enforce);
    map.off("moveend", enforce);
  };
}