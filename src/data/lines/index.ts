import { railNetwork } from "@/data/network";
import type { RailLine } from "@/types/rail";
import { nodeMap } from "@/data/network";

/** 노선별 역 목록이 필요한 API·화면 호환용 */
export const railLines: RailLine[] = railNetwork.routes.map((route) => {
  const nodes = nodeMap();
  return {
    id: route.id,
    name: route.name,
    shortName: route.shortName,
    color: route.color,
    trainTypes: route.trainTypes,
    serviceTier: route.serviceTier,
    stations: route.nodeIds
      .map((id) => nodes.get(id))
      .filter((n): n is NonNullable<typeof n> => n != null),
  };
});

export function getLineById(id: string): RailLine | undefined {
  return railLines.find((line) => line.id === id);
}

export { railNetwork };