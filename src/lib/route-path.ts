import { viaCatalog } from "@/data/via-catalog";
import type { MapNode, RailRoute } from "@/types/rail";

const EARTH_RADIUS_KM = 6371;

function toRad(deg: number) {
  return (deg * Math.PI) / 180;
}

function haversineKm(a: [number, number], b: [number, number]) {
  const [lng1, lat1] = a;
  const [lng2, lat2] = b;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(s));
}

function interpolate(
  a: [number, number],
  b: [number, number],
  t: number,
): [number, number] {
  const [lng1, lat1] = a;
  const [lng2, lat2] = b;
  return [lng1 + (lng2 - lng1) * t, lat1 + (lat2 - lat1) * t];
}

export function densifyPath(
  coords: [number, number][],
  stepKm = 14,
): [number, number][] {
  if (coords.length < 2) return coords;

  const out: [number, number][] = [];
  for (let i = 0; i < coords.length - 1; i++) {
    const start = coords[i];
    const end = coords[i + 1];
    out.push(start);
    const dist = haversineKm(start, end);
    const segments = Math.max(1, Math.floor(dist / stepKm));
    for (let s = 1; s < segments; s++) {
      out.push(interpolate(start, end, s / segments));
    }
  }
  out.push(coords[coords.length - 1]);
  return out;
}

function resolveCoord(
  id: string,
  nodes: Map<string, MapNode>,
): [number, number] | null {
  const station = nodes.get(id);
  if (station) return [station.geo.lng, station.geo.lat];
  const via = viaCatalog[id];
  if (via) return [via.geo.lng, via.geo.lat];
  return null;
}

export function buildRoutePath(
  route: RailRoute,
  nodes: Map<string, MapNode>,
): [number, number][] {
  if (route.pathLngLats && route.pathLngLats.length >= 2) {
    return densifyPath(route.pathLngLats, 8);
  }

  const sequence = route.pathIds ?? route.nodeIds;
  const coords = sequence
    .map((id) => resolveCoord(id, nodes))
    .filter((c): c is [number, number] => c != null);

  if (coords.length < 2) return [];

  return densifyPath(coords, 12);
}