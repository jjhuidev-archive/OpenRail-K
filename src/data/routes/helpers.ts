import type { RailRoute } from "@/types/rail";

const CONV = "#64748b";

export function conventionalRoute(
  id: string,
  name: string,
  shortName: string,
  nodeIds: string[],
  trainTypes: string[] = ["무궁화", "ITX"],
  pathIds?: string[],
): RailRoute {
  return {
    id,
    name,
    shortName,
    color: CONV,
    operator: "korail",
    serviceTier: "conventional",
    trainTypes,
    nodeIds,
    pathIds: pathIds ?? nodeIds,
  };
}