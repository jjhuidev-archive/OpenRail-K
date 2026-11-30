import type { MapNode, StationKind } from "@/types/rail";

export function st(
  id: string,
  name: string,
  lat: number,
  lng: number,
  kind: StationKind = "stop",
): MapNode {
  return { id, name, geo: { lat, lng }, kind };
}