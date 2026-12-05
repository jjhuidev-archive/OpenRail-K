import type { Map as MapLibreMap } from "maplibre-gl";

const USER_LOCATION_ZOOM = 13;

export function geolocationErrorMessage(code: number): string {
  switch (code) {
    case 1:
      return "위치 권한이 필요합니다. 브라우저 설정에서 허용해 주세요.";
    case 2:
      return "현재 위치를 가져올 수 없습니다.";
    case 3:
      return "위치 요청 시간이 초과되었습니다.";
    default:
      return "현재 위치를 사용할 수 없습니다.";
  }
}

export function flyMapToUserLocation(
  map: MapLibreMap,
  longitude: number,
  latitude: number,
): void {
  const zoom = Math.max(map.getZoom(), USER_LOCATION_ZOOM);
  map.easeTo({
    center: [longitude, latitude],
    zoom,
    pitch: 0,
    bearing: 0,
    roll: 0,
    duration: 500,
    essential: true,
  });
}

export type RequestUserLocationResult =
  | { ok: true; longitude: number; latitude: number }
  | { ok: false; message: string };

export function requestUserLocation(): Promise<RequestUserLocationResult> {
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    return Promise.resolve({
      ok: false,
      message: "이 브라우저에서는 위치를 사용할 수 없습니다.",
    });
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          ok: true,
          longitude: position.coords.longitude,
          latitude: position.coords.latitude,
        });
      },
      (error) => {
        resolve({
          ok: false,
          message: geolocationErrorMessage(error.code),
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 15_000,
        maximumAge: 60_000,
      },
    );
  });
}