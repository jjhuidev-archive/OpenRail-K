"use client";

import { nodeMap, routesAtNode } from "@/data/network";
import {
  stationDisplayName,
  stationRouteSubtitle,
} from "@/lib/station-callout";

type MapMobileBottomSheetProps = {
  selectedNodeId: string | null;
};

export function MapMobileBottomSheet({
  selectedNodeId,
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
          <span className="station-callout__badge">정차</span>
        </div>
        <p className="station-callout__subtitle">{stationRouteSubtitle(routes)}</p>
      </article>
    </section>
  );
}