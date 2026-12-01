import type { RailRoute } from "@/types/rail";
import routeNodeIds from "@/data/generated/route-node-ids.json";
import { conventionalLineRoutes } from "./conventional-lines";
import { phase4Routes } from "./phase4-routes";
import { phase5Routes } from "./phase5-routes";
import { phase7Routes } from "./phase7-routes";
import { phase8Map2026Routes } from "./phase8-map2026-routes";
import { phase9StubRoutes } from "./phase9-stub-routes";
import { plannedRoutes } from "./planned-routes";
import { highSpeedRoutes } from "./high-speed";

const nodeIdOverrides = routeNodeIds as Record<string, string[]>;

function applyNodeOverrides(routes: RailRoute[]): RailRoute[] {
  return routes.map((route) => {
    const override = nodeIdOverrides[route.id];
    if (!override) return route;
    return {
      ...route,
      nodeIds: override,
      /** 형상·철로 스냅은 원래 pathIds(앵커·via)만 사용 — OSM 보강 역은 nodeIds에만 반영 */
    };
  });
}

const baseRoutes: RailRoute[] = [
  ...highSpeedRoutes,
  ...conventionalLineRoutes,
  ...phase4Routes,
  ...phase5Routes,
  ...phase7Routes,
  ...phase8Map2026Routes,
  ...phase9StubRoutes,
  ...plannedRoutes,
];

export const allRoutes = applyNodeOverrides(baseRoutes);

export {
  highSpeedRoutes,
  conventionalLineRoutes,
  phase4Routes,
  phase5Routes,
  phase7Routes,
  phase8Map2026Routes,
  phase9StubRoutes,
  plannedRoutes,
};