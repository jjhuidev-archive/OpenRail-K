#!/usr/bin/env node
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const stopsDir = join(root, "data/reference/stops");

const { conventionalLineRoutes } = await import("../src/data/routes/conventional-lines.ts");
const { phase4Routes } = await import("../src/data/routes/phase4-routes.ts");
const { phase5Routes } = await import("../src/data/routes/phase5-routes.ts");
const { phase7Routes } = await import("../src/data/routes/phase7-routes.ts");
const { phase8Map2026Routes } = await import("../src/data/routes/phase8-map2026-routes.ts");
const { phase9StubRoutes } = await import("../src/data/routes/phase9-stub-routes.ts");
const { highSpeedRoutes } = await import("../src/data/routes/high-speed.ts");
const { plannedRoutes } = await import("../src/data/routes/planned-routes.ts");

const byId = new Map(
  [
    ...highSpeedRoutes,
    ...conventionalLineRoutes,
    ...phase4Routes,
    ...phase5Routes,
    ...phase7Routes,
    ...phase8Map2026Routes,
    ...phase9StubRoutes,
    ...plannedRoutes,
  ].map((r) => [r.id, r]),
);

for (const f of readdirSync(stopsDir).filter((x) => x.endsWith(".json"))) {
  const j = JSON.parse(readFileSync(join(stopsDir, f), "utf8"));
  const route = byId.get(j.routeId);
  if (!route) continue;
  const ref = j.stops?.map((s) => s.stationId) ?? [];
  const nodes = route.nodeIds ?? [];
  const path = route.pathIds ?? nodes;
  const same =
    ref.length === nodes.length && ref.every((id, i) => id === nodes[i]);
  if (!j.verified || !same) {
    console.log(
      j.routeId,
      "verified=" + j.verified,
      "ref=" + ref.length,
      "node=" + nodes.length,
      same ? "MATCH" : "MISMATCH",
    );
    if (!same && ref.length === nodes.length) {
      for (let i = 0; i < ref.length; i++) {
        if (ref[i] !== nodes[i]) console.log("  ", i + 1, ref[i], "!=", nodes[i]);
      }
    }
  }
}