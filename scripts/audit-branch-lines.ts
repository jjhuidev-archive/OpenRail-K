/**
 * 81지선 메타 ↔ OpenRail branch route 커버리지
 * npm run audit:branch-lines
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { allRoutes } from "../src/data/routes";

const root = join(import.meta.dirname, "..");
const BRANCH_PATH = join(root, "data/reference/korail-map-branch-lines-2026.json");
const MAP_PATH = join(root, "data/reference/route-official-line-map.json");

const branchDoc = JSON.parse(readFileSync(BRANCH_PATH, "utf8")) as {
  summary: { mapBranchLineCount: number; openRailBranchRoutes: number };
  branches: { key: string; routeIds: string[] }[];
};
const mapDoc = JSON.parse(readFileSync(MAP_PATH, "utf8")) as {
  routes: Record<string, { relation: string; branchName?: string }>;
};

const routeIds = new Set(allRoutes.map((r) => r.id));
const branchRouteIds = new Set<string>();
for (const b of branchDoc.branches) {
  for (const id of b.routeIds) branchRouteIds.add(id);
}

let exitCode = 0;
for (const id of branchRouteIds) {
  if (!routeIds.has(id)) {
    exitCode = 1;
    console.error(`branch catalog unknown routeId: ${id}`);
  }
}

const mappedBranch = Object.entries(mapDoc.routes).filter(
  ([, e]) => e.relation === "branch" || e.branchName,
);
for (const [id] of mappedBranch) {
  if (!branchRouteIds.has(id) && mapDoc.routes[id]?.relation === "branch") {
    console.warn(`branch relation but not in catalog: ${id}`);
  }
}

console.log(
  `정본 지선 수(표): ${branchDoc.summary.mapBranchLineCount} · catalog branches: ${branchDoc.branches.length} · catalog routeIds: ${branchRouteIds.size}`,
);
if (exitCode === 0) console.log("OK: audit:branch-lines");
process.exit(exitCode);