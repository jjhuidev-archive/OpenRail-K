"use client";

import { nodeMap } from "@/data/network";
import { stationDisplayName } from "@/lib/station-callout";

export type MapActiveJourneyStripProps = {
  depStationId: string | null;
  arrStationId: string | null;
  onReset: () => void;
  className?: string;
};

function journeyLabel(
  depStationId: string | null,
  arrStationId: string | null,
): string | null {
  const nodes = nodeMap();
  const dep = depStationId ? nodes.get(depStationId) : undefined;
  const arr = arrStationId ? nodes.get(arrStationId) : undefined;
  if (dep && arr) {
    return `${stationDisplayName(dep)} → ${stationDisplayName(arr)}`;
  }
  if (dep) return `${stationDisplayName(dep)} · 출발`;
  if (arr) return `${stationDisplayName(arr)} · 도착`;
  return null;
}

export function MapActiveJourneyStrip({
  depStationId,
  arrStationId,
  onReset,
  className = "",
}: MapActiveJourneyStripProps) {
  const label = journeyLabel(depStationId, arrStationId);
  if (!label) return null;

  return (
    <div
      className={`map-active-journey-strip pointer-events-auto ${className}`.trim()}
      role="status"
    >
      <span className="map-active-journey-strip__label">{label}</span>
      <button
        type="button"
        className="map-active-journey-strip__reset"
        onClick={onReset}
      >
        경로 리셋
      </button>
    </div>
  );
}