import {
  tagoStationByNodeId,
  tagoStationByOpenRailId,
  type TagoStationRow,
} from "@/lib/tago/stations-data";

/** 지도 stationId · TAGO nodeId 중 하나로 역 행 해석 */
export function resolveJourneyTagoStation(
  nodeId: string | null | undefined,
  openRailStationId: string | null | undefined,
): TagoStationRow | null {
  if (nodeId) {
    const byNode = tagoStationByNodeId(nodeId);
    if (byNode) return byNode;
  }
  if (openRailStationId) {
    const byOpenRail = tagoStationByOpenRailId(openRailStationId);
    if (byOpenRail) return byOpenRail;
  }
  return null;
}

export function isJourneyScheduleReady(
  depNodeId: string | null | undefined,
  depStationId: string | null | undefined,
  arrNodeId: string | null | undefined,
  arrStationId: string | null | undefined,
): boolean {
  const dep = resolveJourneyTagoStation(depNodeId, depStationId);
  const arr = resolveJourneyTagoStation(arrNodeId, arrStationId);
  if (!dep || !arr) return false;
  return dep.nodeId !== arr.nodeId;
}