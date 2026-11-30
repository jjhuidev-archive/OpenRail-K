import { allStations } from "../src/data/stations";
import { allRoutes } from "../src/data/routes";

const stationIds = new Set(allStations.map((s) => s.id));
const missing: { route: string; nodeId: string }[] = [];

for (const route of allRoutes) {
  for (const nodeId of route.nodeIds) {
    if (!stationIds.has(nodeId)) missing.push({ route: route.id, nodeId });
  }
}

console.log(
  `stations ${allStations.length} · routes ${allRoutes.length} · used on routes ${new Set(allRoutes.flatMap((r) => r.nodeIds)).size}`,
);

if (missing.length) {
  console.error("Missing nodeIds:", missing);
  process.exit(1);
}

console.log("OK: all route nodeIds resolve to stations");