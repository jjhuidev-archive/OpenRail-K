import { Marker, type Map as MapLibreMap } from "maplibre-gl";
import { nodeLngLat } from "@/lib/geojson";
import type { MapNode } from "@/types/rail";

const MARKER_WRAPPER_CLASS = "station-active-marker";

function buildMarkerElement(name: string): HTMLElement {
  const root = document.createElement("div");
  root.className = MARKER_WRAPPER_CLASS;
  root.setAttribute("role", "img");
  root.setAttribute("aria-label", `선택된 역 ${name}`);

  /* 루트는 MapLibre가 transform으로 위치 잡음 — transform/animation 금지 */
  root.innerHTML = `
    <div class="station-active-marker__content">
      <div class="station-active-marker__label">${escapeHtml(name)}</div>
      <div class="station-active-marker__pin-wrap">
        <span class="station-active-marker__pulse" aria-hidden="true"></span>
        <span class="station-active-marker__pin" aria-hidden="true">
          <svg width="30" height="38" viewBox="0 0 30 38" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path class="station-active-marker__pin-body" d="M15 1C7.82 1 1.5 7.32 1.5 14.5c0 10.2 13.5 21.5 13.5 21.5S28.5 24.7 28.5 14.5C28.5 7.32 22.18 1 15 1z"/>
            <circle class="station-active-marker__pin-dot" cx="15" cy="14.5" r="5.25"/>
          </svg>
        </span>
      </div>
    </div>
  `;

  return root;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function syncStationActiveMarker(
  map: MapLibreMap,
  markerRef: { current: Marker | null },
  node: MapNode | undefined,
  nodes: Map<string, MapNode>,
): void {
  if (!node) {
    markerRef.current?.remove();
    markerRef.current = null;
    return;
  }

  const lngLat = nodeLngLat(node, nodes);
  const el = buildMarkerElement(node.name);

  if (markerRef.current) {
    markerRef.current.setLngLat(lngLat);
    const container = markerRef.current.getElement();
    const label = container.querySelector(".station-active-marker__label");
    if (label) label.textContent = node.name;
    return;
  }

  markerRef.current = new Marker({
    element: el,
    anchor: "bottom",
    offset: [0, 2],
  })
    .setLngLat(lngLat)
    .addTo(map);
}

export function removeStationActiveMarker(markerRef: {
  current: Marker | null;
}): void {
  markerRef.current?.remove();
  markerRef.current = null;
}