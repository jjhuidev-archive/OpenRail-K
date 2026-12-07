/**
 * 철도중심선/OSM 백드롭 그래프 위에서 PDF·데이터 노선(pathIds)을 스냅
 * → src/data/routes/snapped-paths.json
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { FeatureCollection, LineString } from "geojson";
import { highSpeedRoutes } from "../src/data/routes/high-speed";
import { conventionalLineRoutes } from "../src/data/routes/conventional-lines";
import { phase4Routes } from "../src/data/routes/phase4-routes";
import { phase5Routes } from "../src/data/routes/phase5-routes";
import { phase7Routes } from "../src/data/routes/phase7-routes";
import { phase8Map2026Routes } from "../src/data/routes/phase8-map2026-routes";
import { phase9StubRoutes } from "../src/data/routes/phase9-stub-routes";
import { plannedRoutes } from "../src/data/routes/planned-routes";
import { allStations } from "../src/data/stations";
import { viaCatalog } from "../src/data/via-catalog";
import { densifyPath } from "./lib/geo.mjs";
import { buildRailGraph, pathAlongRails } from "./lib/rail-graph.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const CENTERLINE = join(__dirname, "../public/data/korea-rail-centerline.geojson");
const OSM = join(__dirname, "../public/data/korea-rail-backdrop.geojson");
const OUT = join(__dirname, "../src/data/routes/snapped-paths.json");

const stationById = new Map(allStations.map((s) => [s.id, s]));

function resolveCoord(id: string): [number, number] | null {
  const station = stationById.get(id);
  if (station) return [station.geo.lng, station.geo.lat];
  const via = viaCatalog[id];
  if (via) return [via.geo.lng, via.geo.lat];
  return null;
}

function clipToBbox(
  features: FeatureCollection<LineString>["features"],
  west: number,
  south: number,
  east: number,
  north: number,
) {
  return features.filter((f) => {
    const g = f.geometry;
    if (!g) return false;
    const lines =
      g.type === "LineString"
        ? [g.coordinates]
        : g.type === "MultiLineString"
          ? g.coordinates
          : [];
    for (const line of lines) {
      for (const c of line) {
        const [lng, lat] = c as [number, number];
        if (lng >= west && lng <= east && lat >= south && lat <= north) return true;
      }
    }
    return false;
  });
}

function loadRails(bbox?: { west: number; south: number; east: number; north: number }) {
  const paths = [
    { path: CENTERLINE, label: "vworld centerline" },
    { path: OSM, label: "osm" },
  ];
  const features: FeatureCollection<LineString>["features"] = [];
  for (const { path, label } of paths) {
    if (!existsSync(path)) continue;
    const raw = JSON.parse(readFileSync(path, "utf8")) as FeatureCollection;
    const count = raw.features?.length ?? 0;
    if (!count) continue;
    console.log(`Rails: ${label} (${count} features)`);
    for (const f of raw.features) {
      if (
        f.geometry?.type === "LineString" ||
        f.geometry?.type === "MultiLineString"
      ) {
        features.push(f as FeatureCollection<LineString>["features"][number]);
      }
    }
  }
  const clipped = bbox
    ? clipToBbox(features, bbox.west, bbox.south, bbox.east, bbox.north)
    : features;
  if (bbox) {
    console.log(
      `BBox clip: ${clipped.length}/${features.length} features (${bbox.west.toFixed(2)},${bbox.south.toFixed(2)}..${bbox.east.toFixed(2)},${bbox.north.toFixed(2)})`,
    );
  }
  const collection: FeatureCollection<LineString> = {
    type: "FeatureCollection",
    features: clipped,
  };
  return collection;
}

function main() {
  const routesForSnap = [
    ...highSpeedRoutes,
    ...conventionalLineRoutes,
    ...phase4Routes,
    ...phase5Routes,
    ...phase7Routes,
    ...phase8Map2026Routes,
    ...phase9StubRoutes,
    ...plannedRoutes,
  ];

  const only = process.env.SNAP_ROUTES?.split(",").map((s) => s.trim()).filter(Boolean);
  const snapList = only?.length
    ? routesForSnap.filter((r) => only.includes(r.id))
    : routesForSnap;

  const pathIdOverride = process.env.SNAP_PATH_IDS?.split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const useFullRails = process.env.SNAP_USE_FULL_RAILS === "1";
  const steinerStepKm = Number(process.env.SNAP_STEINER_STEP_KM ?? 2.5);
  const snapRadii = (process.env.SNAP_SNAP_RADII ?? "6,12,22,40,70,100,150,200,250")
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n) && n > 0);

  let bbox: { west: number; south: number; east: number; north: number } | undefined;
  if (only?.length && !useFullRails) {
    const fixed = process.env.SNAP_BBOX?.split(",").map((s) => Number(s.trim()));
    if (fixed?.length === 4 && fixed.every(Number.isFinite)) {
      const [south, west, north, east] = fixed;
      bbox = { west, south, east, north };
    } else {
      let west = Infinity;
      let south = Infinity;
      let east = -Infinity;
      let north = -Infinity;
      for (const route of snapList) {
        const sequence =
          pathIdOverride?.length && snapList.length === 1
            ? pathIdOverride
            : (route.pathIds ?? route.nodeIds);
        for (const id of sequence) {
          const c = resolveCoord(id);
          if (!c) continue;
          const [lng, lat] = c;
          west = Math.min(west, lng);
          south = Math.min(south, lat);
          east = Math.max(east, lng);
          north = Math.max(north, lat);
        }
      }
      const pad = Number(process.env.SNAP_BBOX_PAD ?? 0.28);
      bbox = { west: west - pad, south: south - pad, east: east + pad, north: north + pad };
    }
  }

  const collection = loadRails(bbox);
  if (collection.features.length < 10) {
    console.error(
      "Not enough rail geometry. Run:\n  npm run fetch:osm-rails\n  or add VWorld SHP → npm run ingest:vworld-rails",
    );
    process.exit(1);
  }

  const graph = buildRailGraph(collection);
  console.log(
    `Graph: ${graph.nodes.size} nodes, ${graph.edges.length} edges`,
  );

  const output: Record<string, [number, number][]> = {};
  let ok = 0;
  let fallback = 0;

  for (const route of snapList) {
    const sequence =
      pathIdOverride?.length && snapList.length === 1
        ? pathIdOverride
        : (route.pathIds ?? route.nodeIds);
    const waypoints = sequence
      .map((id) => resolveCoord(id))
      .filter((c): c is [number, number] => c != null);
    if (waypoints.length < 2) continue;

    let coords = pathAlongRails(graph, waypoints, {
      snapRadii: snapRadii.length ? snapRadii : [6, 12, 22, 40, 70, 100, 150],
      steinerStepKm: Number.isFinite(steinerStepKm) ? steinerStepKm : 2.5,
    });
    if (coords.length < 2) {
      if (only?.length) {
        console.warn(`Skip ${route.id}: no rail path (no straight fallback in SNAP_ROUTES mode)`);
        continue;
      }
      coords = densifyPath(waypoints, 10);
      fallback++;
    } else {
      ok++;
    }
    const minPlannedPoints = Number(process.env.PLANNED_MIN_SNAP_POINTS ?? 50);
    const maxStopOffsetM = () => {
      let maxM = 0;
      for (const id of route.nodeIds) {
        const c = resolveCoord(id);
        if (!c) continue;
        const [wpLng, wpLat] = c;
        let best = Infinity;
        for (const [lng, lat] of coords) {
          const midLat = (lat + wpLat) / 2;
          const d = Math.hypot(
            (lng - wpLng) * 111000 * Math.cos((midLat * Math.PI) / 180),
            (lat - wpLat) * 111000,
          );
          best = Math.min(best, d);
        }
        maxM = Math.max(maxM, best);
      }
      return maxM;
    };
    const maxPlannedStopM = Number(process.env.PLANNED_MAX_STOP_OFFSET_M ?? 1500);
    if (route.routeStatus === "under-construction") {
      const useCorridor =
        coords.length < minPlannedPoints || maxStopOffsetM() > maxPlannedStopM;
      if (useCorridor) {
        coords = densifyPath(waypoints, 1.2);
        if (ok > 0) ok--;
        fallback++;
      }
    }
    output[route.id] = coords;
  }

  const prev = existsSync(OUT)
    ? (JSON.parse(readFileSync(OUT, "utf8")) as Record<string, [number, number][]>)
    : {};
  const merged = only?.length ? { ...prev, ...output } : output;
  writeFileSync(OUT, JSON.stringify(merged, null, 2));
  console.log(
    `Wrote ${Object.keys(output).length} routes (${ok} snapped, ${fallback} fallback) → ${OUT}`,
  );
}

main();