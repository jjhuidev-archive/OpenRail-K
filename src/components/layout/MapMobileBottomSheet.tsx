"use client";

import { nodeMap, routesAtNode } from "@/data/network";
import {
  stationDisplayName,
  stationRouteSubtitle,
} from "@/lib/station-callout";

type MapMobileBottomSheetProps = {
  selectedNodeId: string | null;
  onDismiss?: () => void;
};

export function MapMobileBottomSheet({
  selectedNodeId,
  onDismiss,
}: MapMobileBottomSheetProps) {
  if (!selectedNodeId) return null;

  const node = nodeMap().get(selectedNodeId);
  if (!node) return null;

  const routes = routesAtNode(selectedNodeId);

  return (
    <section className="map-mobile-sheet" aria-label="역 정보">
      <div className="map-mobile-sheet__handle" aria-hidden />
      <article className="map-mobile-sheet__station">
        <div className="station-callout__head">
          <h2 className="station-callout__title">{stationDisplayName(node)}</h2>
          <div className="station-callout__head-actions">
            <span className="station-callout__badge">정차</span>
            {onDismiss ? (
              <button
                type="button"
                className="station-callout__close"
                aria-label="역 선택 닫기"
                onClick={onDismiss}
              >
                <span aria-hidden="true">×</span>
              </button>
            ) : null}
          </div>
        </div>
        <p className="station-callout__subtitle">{stationRouteSubtitle(routes)}</p>
      </article>
    </section>
  );
}