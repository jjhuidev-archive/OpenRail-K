import { Marker, type Map as MapLibreMap } from "maplibre-gl";
import { nodeLngLat } from "@/lib/geojson";
import {
  stationDisplayName,
  stationRouteSubtitle,
} from "@/lib/station-callout";
import type { MapNode, RailRoute } from "@/types/rail";

const MARKER_WRAPPER_CLASS = "station-active-marker";

export type StationCalloutOptions = {
  routes: RailRoute[];
  onClose?: () => void;
};

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function buildMarkerElement(
  node: MapNode,
  callout: StationCalloutOptions,
): HTMLElement {
  const root = document.createElement("div");
  root.className = MARKER_WRAPPER_CLASS;
  root.setAttribute("role", "group");
  root.setAttribute("aria-label", `선택된 역 ${stationDisplayName(node)}`);

  const title = escapeHtml(stationDisplayName(node));
  const subtitle = escapeHtml(stationRouteSubtitle(callout.routes));

  root.innerHTML = `
    <div class="station-active-marker__content">
      <div class="station-callout">
        <div class="station-callout__head">
          <b class="station-callout__title">${title}</b>
          <div class="station-callout__head-actions">
            <span class="station-callout__badge">정차</span>
            <button type="button" class="station-callout__close" aria-label="역 선택 닫기">
              <span aria-hidden="true">×</span>
            </button>
          </div>
        </div>
        <div class="station-callout__subtitle">${subtitle}</div>
      </div>
      <div class="station-active-marker__pin-wrap" aria-hidden="true"></div>
    </div>
  `;

  wireCloseButton(root, callout.onClose);

  const pinWrap = root.querySelector(".station-active-marker__pin-wrap");
  if (pinWrap) {
    const pinImg = document.createElement("img");
    pinImg.src = "/markers/pin-selected.png";
    pinImg.width = 40;
    pinImg.height = 54;
    pinImg.alt = "";
    pinImg.draggable = false;
    pinImg.className = "station-active-marker__pin-img";
    pinWrap.appendChild(pinImg);
  }

  return root;
}

function wireCloseButton(root: HTMLElement, onClose?: () => void): void {
  const button = root.querySelector<HTMLButtonElement>(".station-callout__close");
  if (!button) return;
  button.onclick = (event) => {
    event.preventDefault();
    event.stopPropagation();
    onClose?.();
  };
}

function updateCalloutContent(
  root: HTMLElement,
  node: MapNode,
  callout: StationCalloutOptions,
): void {
  const title = root.querySelector(".station-callout__title");
  const subtitle = root.querySelector(".station-callout__subtitle");
  if (title) title.textContent = stationDisplayName(node);
  if (subtitle) subtitle.textContent = stationRouteSubtitle(callout.routes);
  wireCloseButton(root, callout.onClose);
}

export function syncStationActiveMarker(
  map: MapLibreMap,
  markerRef: { current: Marker | null },
  node: MapNode | undefined,
  nodes: Map<string, MapNode>,
  callout?: StationCalloutOptions,
): void {
  if (!node) {
    markerRef.current?.remove();
    markerRef.current = null;
    return;
  }

  const lngLat = nodeLngLat(node, nodes);
  const options: StationCalloutOptions = callout ?? { routes: [] };

  if (markerRef.current) {
    markerRef.current.setLngLat(lngLat);
    updateCalloutContent(markerRef.current.getElement(), node, options);
    return;
  }

  markerRef.current = new Marker({
    element: buildMarkerElement(node, options),
    anchor: "bottom",
    offset: [0, 0],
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