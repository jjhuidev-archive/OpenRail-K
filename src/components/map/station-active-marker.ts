import { Marker, type Map as MapLibreMap } from "maplibre-gl";
import { createPin } from "@/components/map/station-markers";
import { nodeLngLat } from "@/lib/geojson";
import {
  stationDisplayName,
  stationRoutesHtml,
} from "@/lib/station-callout";
import type { MapNode, RailRoute } from "@/types/rail";

const MARKER_WRAPPER_CLASS = "station-active-marker";

export type StationCalloutOptions = {
  routes: RailRoute[];
  onClose?: () => void;
  onSetDeparture?: () => void;
  onSetArrival?: () => void;
  journeyDepStationId?: string | null;
  journeyArrStationId?: string | null;
  activeStationId?: string;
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
  const routesBlock = stationRoutesHtml(callout.routes);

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
        <div class="station-callout__routes-host">${routesBlock}</div>
        <div class="station-callout__journey" role="group" aria-label="출발·도착 설정">
          <button type="button" class="station-callout__journey-btn station-callout__journey-btn--dep" data-journey="dep">
            출발
          </button>
          <button type="button" class="station-callout__journey-btn station-callout__journey-btn--arr" data-journey="arr">
            도착
          </button>
        </div>
      </div>
      <div class="station-active-marker__pin-wrap" aria-hidden="true"></div>
    </div>
  `;

  wireCloseButton(root, callout.onClose);
  wireJourneyButtons(root, callout);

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

function journeyButtonState(
  callout: StationCalloutOptions,
): { depActive: boolean; arrActive: boolean } {
  const id = callout.activeStationId;
  return {
    depActive: Boolean(id && callout.journeyDepStationId === id),
    arrActive: Boolean(id && callout.journeyArrStationId === id),
  };
}

function wireJourneyButtons(root: HTMLElement, callout: StationCalloutOptions): void {
  const dep = root.querySelector<HTMLButtonElement>(
    '[data-journey="dep"]',
  );
  const arr = root.querySelector<HTMLButtonElement>(
    '[data-journey="arr"]',
  );
  const { depActive, arrActive } = journeyButtonState(callout);

  if (dep) {
    dep.classList.toggle("station-callout__journey-btn--active", depActive);
    dep.setAttribute("aria-pressed", depActive ? "true" : "false");
    dep.onclick = (event) => {
      event.preventDefault();
      event.stopPropagation();
      callout.onSetDeparture?.();
    };
  }
  if (arr) {
    arr.classList.toggle("station-callout__journey-btn--active", arrActive);
    arr.setAttribute("aria-pressed", arrActive ? "true" : "false");
    arr.onclick = (event) => {
      event.preventDefault();
      event.stopPropagation();
      callout.onSetArrival?.();
    };
  }
}

function updateCalloutContent(
  root: HTMLElement,
  node: MapNode,
  callout: StationCalloutOptions,
): void {
  const title = root.querySelector(".station-callout__title");
  const routesHost = root.querySelector(".station-callout__routes-host");
  if (title) title.textContent = stationDisplayName(node);
  if (routesHost) routesHost.innerHTML = stationRoutesHtml(callout.routes);
  wireCloseButton(root, callout.onClose);
  wireJourneyButtons(root, callout);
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

/** 모바일: 콜아웃 없이 선택 핀만 */
export function syncStationSelectionPin(
  map: MapLibreMap,
  markerRef: { current: Marker | null },
  node: MapNode | undefined,
  nodes: Map<string, MapNode>,
): void {
  if (!node) {
    removeStationActiveMarker(markerRef);
    return;
  }
  const lngLat = nodeLngLat(node, nodes);
  if (!markerRef.current) {
    markerRef.current = createPin("selected", lngLat);
    markerRef.current.addTo(map);
    return;
  }
  markerRef.current.setLngLat(lngLat);
}