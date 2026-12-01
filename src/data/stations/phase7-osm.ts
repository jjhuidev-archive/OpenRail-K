import type { MapNode, StationKind } from "@/types/rail";
import korailGenerated from "@/data/generated/korail-stations.json";

type GeneratedStation = {
  id: string;
  name: string;
  geo: { lat: number; lng: number };
  kind?: StationKind;
  osmId: number;
};

function distKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lng - a.lng) * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

/** 7단계: OSM 코레일 역 (기존 수동 역과 350m 이내는 제외) */
export function phase7OsmStations(existing: MapNode[]): MapNode[] {
  const list = (korailGenerated as { stations: GeneratedStation[] }).stations;
  const used = [...existing];
  const out: MapNode[] = [];

  for (const s of list) {
    const node: MapNode = {
      id: `osm-${s.osmId}`,
      name: s.name,
      geo: s.geo,
      kind: s.kind ?? "stop",
    };
    const dup =
      used.some((e) => distKm(e.geo, node.geo) < 0.35) ||
      used.some((e) => e.name === node.name && distKm(e.geo, node.geo) < 1.5);
    if (dup) continue;
    out.push(node);
    used.push(node);
  }
  return out;
}