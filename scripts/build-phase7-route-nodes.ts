/**
 * OSM·7단계 역으로 기존 노선 nodeIds 보강 → src/data/generated/route-node-ids.json
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { allStations } from "../src/data/stations";
import { highSpeedRoutes } from "../src/data/routes/high-speed";
import { conventionalLineRoutes } from "../src/data/routes/conventional-lines";
import { phase4Routes } from "../src/data/routes/phase4-routes";
import { phase5Routes } from "../src/data/routes/phase5-routes";
import { phase7Routes } from "../src/data/routes/phase7-routes";
import { phase8Map2026Routes } from "../src/data/routes/phase8-map2026-routes";
import { phase9StubRoutes } from "../src/data/routes/phase9-stub-routes";
import { plannedRoutes } from "../src/data/routes/planned-routes";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, "../src/data/generated/route-node-ids.json");

const baseRoutes = [
  ...highSpeedRoutes,
  ...conventionalLineRoutes,
  ...phase4Routes,
  ...phase5Routes,
  ...phase7Routes,
  ...phase8Map2026Routes,
  ...phase9StubRoutes,
  ...plannedRoutes,
];

const stationById = new Map(allStations.map((s) => [s.id, s]));

function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function pointAlongSegment(
  pLat: number,
  pLng: number,
  aLat: number,
  aLng: number,
  bLat: number,
  bLng: number,
): { distKm: number; t: number } {
  const ax = aLng;
  const ay = aLat;
  const bx = bLng;
  const by = bLat;
  const px = pLng;
  const py = pLat;
  const dx = bx - ax;
  const dy = by - ay;
  if (dx === 0 && dy === 0) {
    return { distKm: haversineKm(pLat, pLng, aLat, aLng), t: 0 };
  }
  let t = ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy);
  t = Math.max(0, Math.min(1, t));
  const projLat = ay + t * dy;
  const projLng = ax + t * dx;
  return {
    distKm: haversineKm(pLat, pLng, projLat, projLng),
    t,
  };
}

const MAX_DIST_KM = 3.2;
/** 수동 역 순서가 충분하면 OSM 보강 생략 */
const SKIP_DENSIFY_MIN_ANCHORS = 18;
const osmStations = allStations.filter((s) => s.id.startsWith("osm-"));

/** @type {Record<string, string[]>} */
const overrides: Record<string, string[]> = {};

for (const route of baseRoutes) {
  const ids = route.nodeIds.filter((id) => stationById.has(id));
  if (ids.length < 2) continue;
  if (route.densify === false) continue;
  if (ids.length >= SKIP_DENSIFY_MIN_ANCHORS) continue;

  const candidates: { id: string; seg: number; t: number }[] = [];
  for (const g of osmStations) {
    if (ids.includes(g.id)) continue;
    let bestDist = Infinity;
    let bestSeg = -1;
    let bestT = 0;
    for (let i = 0; i < ids.length - 1; i++) {
      const a = stationById.get(ids[i])!;
      const b = stationById.get(ids[i + 1])!;
      const { distKm, t } = pointAlongSegment(
        g.geo.lat,
        g.geo.lng,
        a.geo.lat,
        a.geo.lng,
        b.geo.lat,
        b.geo.lng,
      );
      if (distKm < bestDist) {
        bestDist = distKm;
        bestSeg = i;
        bestT = t;
      }
    }
    if (bestDist <= MAX_DIST_KM) {
      candidates.push({ id: g.id, seg: bestSeg, t: bestT });
    }
  }

  if (!candidates.length) continue;

  const bySeg = new Map<number, { id: string; t: number }[]>();
  for (const c of candidates) {
    const list = bySeg.get(c.seg) ?? [];
    list.push(c);
    bySeg.set(c.seg, list);
  }

  const unique: string[] = [];
  for (let i = 0; i < ids.length; i++) {
    unique.push(ids[i]);
    if (i >= ids.length - 1) continue;
    const inserts = bySeg.get(i) ?? [];
    inserts.sort((a, b) => a.t - b.t);
    for (const c of inserts) {
      if (!unique.includes(c.id)) unique.push(c.id);
    }
  }
  if (unique.length > ids.length) overrides[route.id] = unique;
}

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(overrides, null, 2));
console.log(
  `route-node-ids: ${Object.keys(overrides).length} routes densified → ${OUT}`,
);