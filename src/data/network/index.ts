import { allStations } from "@/data/stations";
import { allRoutes } from "@/data/routes";
import type { RailNetwork } from "@/types/rail";

export const railNetwork: RailNetwork = {
  nodes: allStations,
  routes: allRoutes,
};

export function nodeMap(network: RailNetwork = railNetwork) {
  return new Map(network.nodes.map((n) => [n.id, n]));
}

export function routesAtNode(
  nodeId: string,
  network: RailNetwork = railNetwork,
) {
  return network.routes.filter((r) => r.nodeIds.includes(nodeId));
}

export {
  EXPANSION_PHASES,
  networkStats,
  type ExpansionPhase,
} from "./phases";