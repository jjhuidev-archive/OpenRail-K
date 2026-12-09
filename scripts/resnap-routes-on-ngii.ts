/**
 * 국토지리정보원 철도중심선 노선명에 맞춰 여객 노선 경로를 다시 붙인다.
 * 중심선 스냅이 기존 경로보다 나을 때만 snapped-paths.json 해당 키를 바꾼다.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Feature, FeatureCollection, LineString, MultiLineString } from "geojson";
import { allRoutes } from "../src/data/routes";
import { allStations } from "../src/data/stations";
import { viaCatalog } from "../src/data/via-catalog";
import { buildRailGraph, pathAlongRails } from "./lib/rail-graph.mjs";
import { haversineKm } from "./lib/geo.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const CENTERLINE = join(__dirname, "../public/data/korea-rail-centerline.geojson");
const OUT = join(__dirname, "../src/data/routes/snapped-paths.json");
const LINE_MAP = join(__dirname, "../data/reference/route-official-line-map.json");
const TABLE = join(__dirname, "../data/reference/korail-map-line-table-2026.json");

type LineFeature = Feature<LineString | MultiLineString>;

type NgiiCenterlineCollection = FeatureCollection & {
  meta?: { source?: string };
};

const EXTRA_NAMES: Record<string, string[]> = {
  "gyeongbu-hsr": ["경부고속철도"],
  "honam-hsr": ["호남고속철도"],
  "suseo-pyeongtaek-hsr": ["수서평택고속철도", "수서평택고속선", "수서고속선"],
  "gangneung-line": ["KTX강릉선", "강릉선"],
  donghae: ["동해선", "동해남부선"],
  "jungbu-naeryuk": ["중부내륙선", "중부내륙철도"],
  "seohae-hongseong": ["서해선"],
  "seohae-daegok-wonsi": ["서해선"],
  "seohae-daegok-neunggok-overlap": ["서해선"],
  ansan: ["안산선"],
  gwacheon: ["과천선"],
  ilsan: ["일산선", "지하철3호선(일산선)"],
  gyeongui: ["경의선"],
  jungang: ["중앙선"],
  gyeonggang: ["경강선"],
  bundang: ["분당선"],
  suin: ["수인선"],
};

const stationById = new Map(allStations.map((station) => [station.id, station]));

function resolveCoord(id: string): [number, number] | null {
  const station = stationById.get(id);
  if (station) return [station.geo.lng, station.geo.lat];
  const via = viaCatalog[id];
  if (via) return [via.geo.lng, via.geo.lat];
  return null;
}

function namesForKeys(keys: string[], lineNameByKey: Map<string, string>): string[] {
  const names = new Set<string>();
  for (const key of keys) {
    const official = lineNameByKey.get(key);
    if (official) {
      names.add(official);
      if (official.endsWith("고속선")) names.add(official.replace(/고속선$/, "고속철도"));
      if (official.endsWith("선")) names.add(official);
    }
    for (const extra of EXTRA_NAMES[key] ?? []) names.add(extra);
  }
  return [...names];
}

function featureMatches(name: string, aliases: string[]): boolean {
  if (!name) return false;
  const parts = name.split(",").map((part) => part.trim());
  return aliases.some((alias) => parts.some((part) => part === alias || part.includes(alias)));
}

function lineCoords(feature: LineFeature): [number, number][][] {
  const geometry = feature.geometry;
  if (!geometry) return [];
  if (geometry.type === "LineString") return [geometry.coordinates as [number, number][]];
  if (geometry.type === "MultiLineString") return geometry.coordinates as [number, number][][];
  return [];
}

function hitsBbox(
  feature: LineFeature,
  west: number,
  south: number,
  east: number,
  north: number,
): boolean {
  for (const line of lineCoords(feature)) {
    for (const [lng, lat] of line) {
      if (lng >= west && lng <= east && lat >= south && lat <= north) return true;
    }
  }
  return false;
}

function maxSegmentKm(path: [number, number][]): number {
  let max = 0;
  for (let i = 0; i < path.length - 1; i++) max = Math.max(max, haversineKm(path[i], path[i + 1]));
  return max;
}

function lengthKm(path: [number, number][]): number {
  let total = 0;
  for (let i = 0; i < path.length - 1; i++) total += haversineKm(path[i], path[i + 1]);
  return total;
}

function straightKm(path: [number, number][]): number {
  let total = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const km = haversineKm(path[i], path[i + 1]);
    if (km > 3) total += km;
  }
  return total;
}

function snapLeg(
  features: LineFeature[],
  a: [number, number],
  b: [number, number],
): [number, number][] {
  const pad = 0.18;
  const west = Math.min(a[0], b[0]) - pad;
  const east = Math.max(a[0], b[0]) + pad;
  const south = Math.min(a[1], b[1]) - pad;
  const north = Math.max(a[1], b[1]) + pad;
  const subset = features.filter((feature) => hitsBbox(feature, west, south, east, north));
  if (subset.length < 1) return [a, b];
  const graph = buildRailGraph(
    { type: "FeatureCollection", features: subset } as FeatureCollection<LineString>,
    { bridgeKm: 0.8 },
  );
  const snapped = pathAlongRails(graph, [a, b], {
    snapRadii: [0.4, 1.2, 2.5, 4],
    steinerStepKm: 6,
  }) as [number, number][];
  if (!snapped || snapped.length < 2) return [a, b];
  const direct = haversineKm(a, b);
  const longest = maxSegmentKm(snapped);
  if (longest > 4 && longest > direct * 0.82) return [a, b];
  return snapped;
}

function snapWaypoints(features: LineFeature[], waypoints: [number, number][]): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < waypoints.length - 1; i++) {
    const leg = snapLeg(features, waypoints[i], waypoints[i + 1]);
    if (out.length && leg.length) leg.shift();
    out.push(...leg);
  }
  return out;
}

function shouldReplace(
  oldPath: [number, number][] | undefined,
  next: [number, number][],
  usedDirectKm: number,
  coverage: number,
): boolean {
  if (coverage < 0.75) return false;
  const newLen = lengthKm(next);
  const straightRatio = straightKm(next) / Math.max(newLen, 0.1);
  if (newLen < 1 || next.length < 2 || straightRatio >= 0.32) return false;
  if (newLen < usedDirectKm * 0.9) return false;
  if (!oldPath || oldPath.length < 2) return true;
  const oldLen = lengthKm(oldPath);
  const newErr = Math.abs(newLen - usedDirectKm);
  const oldErr = Math.abs(oldLen - usedDirectKm);
  const onCenterline =
    straightRatio < 0.08 &&
    newLen >= usedDirectKm * 0.95 &&
    newLen <= usedDirectKm * 1.4;
  const oldIsDetour = oldLen > usedDirectKm * 1.35;
  const refreshExisting =
    onCenterline && newLen <= oldLen * 1.2 && newLen >= oldLen * 0.85;
  return ((newErr + 15 < oldErr && newLen <= oldLen * 1.25) || (onCenterline && oldIsDetour) || refreshExisting);
}

function main() {
  const centerline = JSON.parse(
    readFileSync(CENTERLINE, "utf8"),
  ) as NgiiCenterlineCollection;
  if (centerline.meta?.source && centerline.meta.source !== "ngii-rail-centerline") {
    console.error("centerline is not the NGII ingest. Run ingest:ngii-centerline first.");
    process.exit(1);
  }
  const features = (centerline.features ?? []) as LineFeature[];
  const lineMap = JSON.parse(readFileSync(LINE_MAP, "utf8")) as {
    routes: Record<string, { lineKeys?: string[]; branchName?: string }>;
  };
  const table = JSON.parse(readFileSync(TABLE, "utf8")) as {
    lines: { key: string; lineName: string }[];
  };
  const lineNameByKey = new Map(table.lines.map((line) => [line.key, line.lineName]));
  const prev = JSON.parse(readFileSync(OUT, "utf8")) as Record<string, [number, number][]>;

  let replaced = 0;
  let kept = 0;
  const notes: string[] = [];

  for (const route of allRoutes) {
    if (route.routeStatus === "under-construction") {
      kept++;
      notes.push(`keep ${route.id}: planned`);
      continue;
    }
    const entry = lineMap.routes[route.id];
    const keys = entry?.lineKeys ?? [];
    const aliases = namesForKeys(keys, lineNameByKey).filter((name) => name !== "지선");
    if (entry?.branchName) aliases.push(entry.branchName);
    const matched = aliases.length
      ? features.filter((feature) => featureMatches(String(feature.properties?.name ?? ""), aliases))
      : [];
    const sequence = route.pathIds ?? route.nodeIds;
    const allWaypoints = sequence
      .map((id) => resolveCoord(id))
      .filter((coord): coord is [number, number] => coord != null);
    const waypoints = allWaypoints.filter((coord) => {
        let best = Infinity;
        for (const feature of matched) {
          for (const line of lineCoords(feature)) {
            const step = Math.max(1, Math.floor(line.length / 10));
            for (let i = 0; i < line.length; i += step) {
              best = Math.min(best, haversineKm(coord, line[i]));
            }
          }
        }
        return best <= 6;
      });
    if (matched.length < 2 || waypoints.length < 2) {
      kept++;
      notes.push(`keep ${route.id}: no named centerline (${aliases.join("/") || "no line key"})`);
      continue;
    }
    const next = snapWaypoints(matched, waypoints);
    const usedDirectKm = lengthKm(waypoints);
    const coverage = allWaypoints.length ? waypoints.length / allWaypoints.length : 0;
    if (!shouldReplace(prev[route.id], next, usedDirectKm, coverage)) {
      kept++;
      notes.push(
        `keep ${route.id}: old ${lengthKm(prev[route.id] ?? []).toFixed(0)}km new ${lengthKm(next).toFixed(0)}km straight ${straightKm(next).toFixed(0)}km`,
      );
      continue;
    }
    prev[route.id] = next.map(([lng, lat]) => [
      Math.round(lng * 1e6) / 1e6,
      Math.round(lat * 1e6) / 1e6,
    ]);
    replaced++;
    notes.push(
      `snap ${route.id}: ${lengthKm(prev[route.id]).toFixed(0)}km via ${aliases.slice(0, 3).join(", ")}`,
    );
  }

  writeFileSync(OUT, JSON.stringify(prev));
  console.log(`replaced ${replaced}, kept ${kept}`);
  for (const note of notes) console.log(note);
}

main();
