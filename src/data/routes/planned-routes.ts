import type { RailRoute } from "@/types/rail";
import { conventionalLineColor, trackClassForRoute } from "./korail-line-colors";

const PLANNED_COLOR = "#64748B";

function plannedRoute(
  id: string,
  name: string,
  shortName: string,
  nodeIds: string[],
  pathIds?: string[],
): RailRoute {
  return {
    id,
    name,
    shortName,
    color: PLANNED_COLOR,
    operator: "korail",
    serviceTier: "conventional",
    trackClass: trackClassForRoute(id, "conventional"),
    trainTypes: ["공사중"],
    nodeIds,
    pathIds: pathIds ?? nodeIds,
    routeStatus: "under-construction",
    densify: false,
  };
}

/** 2026.1.1 노선도 점선(공사) 구간 */
export const plannedRoutes: RailRoute[] = [
  plannedRoute(
    "planned-gangneung-jejin",
    "강릉~제진(공사)",
    "제진",
    ["gangneung", "jejin"],
    [
      "gangneung",
      "via-gangneung-coast-north",
      "via-gangneung-coast-mid",
      "via-gangneung-jejin",
      "via-jejin-approach",
      "jejin",
    ],
  ),
  plannedRoute(
    "planned-chuncheon-sokcho",
    "춘천~속초(동해)",
    "속초",
    ["chuncheon", "sokcho-planned"],
    ["chuncheon", "via-chuncheon-sokcho", "via-chuncheon-sokcho-ridge", "sokcho-planned"],
  ),
  plannedRoute(
    "planned-nambu-inland",
    "남부내륙철도(공사)",
    "남부내륙",
    [
      "gimcheon",
      "seongju-planned",
      "hapcheon-planned",
      "jinju",
      "goseong-planned",
      "tongyeong-planned",
      "geoje-planned",
    ],
    [
      "gimcheon",
      "via-nambu-seongju-corridor",
      "seongju-planned",
      "via-nambu-hapcheon-corridor",
      "hapcheon-planned",
      "jinju",
      "via-nambu-goseong-corridor",
      "goseong-planned",
      "tongyeong-planned",
      "via-nambu-geoje-corridor",
      "geoje-planned",
    ],
  ),
];