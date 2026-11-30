import { config } from "maplibre-gl";

let configured = false;

/**
 * Turbopack/Next에서는 기본 worker 경로가 깨져 타일이 안 그려짐(흰 화면).
 * public/maplibre-gl-worker.mjs 를 worker로 지정합니다.
 */
export function configureMapLibreWorker() {
  if (configured || typeof window === "undefined") return;
  configured = true;
  config.WORKER_URL = `${window.location.origin}/maplibre-gl-worker.mjs`;
}