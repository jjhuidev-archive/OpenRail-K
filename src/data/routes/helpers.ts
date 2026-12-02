import type { RailRoute } from "@/types/rail";
import {
  conventionalLineColor,
  trackClassForRoute,
} from "@/data/routes/korail-line-colors";

export function conventionalRoute(
  id: string,
  name: string,
  shortName: string,
  nodeIds: string[],
  trainTypes: string[] = ["무궁화", "ITX"],
  pathIds?: string[],
  options?: { densify?: boolean },
): RailRoute {
  return {
    id,
    name,
    shortName,
    color: conventionalLineColor(id, shortName),
    operator: "korail",
    serviceTier: "conventional",
    trackClass: trackClassForRoute(id, "conventional"),
    trainTypes,
    nodeIds,
    pathIds: pathIds ?? nodeIds,
    /** OSM 역 자동 보강은 기본 끔 — 예매 정차만 nodeIds에 둠 */
    densify: options?.densify === true,
  };
}