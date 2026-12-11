import { nodeMap, railNetwork } from "@/data/network";
import { searchTagoStations } from "@/lib/tago/stations-data";
import type { MapNode, RailRoute } from "@/types/rail";

export type SearchResult =
  | { type: "station"; node: MapNode; score: number }
  | { type: "route"; route: RailRoute; score: number };

function normalizeQuery(q: string): string {
  return q.trim().toLowerCase().replace(/\s+/g, "");
}

function scoreMatch(text: string, normQuery: string): number | null {
  const normText = text.toLowerCase().replace(/\s+/g, "");
  if (!normQuery) return null;
  if (normText === normQuery) return 100;
  if (normText.startsWith(normQuery)) return 80;
  if (normText.includes(normQuery)) return 50;
  return null;
}

export function searchRail(query: string, limit = 12): SearchResult[] {
  const normQuery = normalizeQuery(query);
  if (normQuery.length < 1) return [];

  const results: SearchResult[] = [];

  const seenStationIds = new Set<string>();
  for (const node of railNetwork.nodes) {
    const score = scoreMatch(node.name, normQuery);
    if (score != null) {
      results.push({ type: "station", node, score });
      seenStationIds.add(node.id);
    }
  }

  for (const row of searchTagoStations(query, 8)) {
    if (!row.stationId || seenStationIds.has(row.stationId)) continue;
    const node = nodeMap().get(row.stationId);
    if (!node) continue;
    const score = scoreMatch(row.name, normQuery);
    if (score != null) {
      results.push({ type: "station", node, score: score - 5 });
      seenStationIds.add(node.id);
    }
  }

  for (const route of railNetwork.routes) {
    const scores = [
      scoreMatch(route.name, normQuery),
      scoreMatch(route.shortName, normQuery),
      scoreMatch(route.id, normQuery),
    ].filter((s): s is number => s != null);
    if (scores.length > 0) {
      results.push({ type: "route", route, score: Math.max(...scores) });
    }
  }

  results.sort((a, b) => b.score - a.score || tieBreak(a, b));
  return results.slice(0, limit);
}

function tieBreak(a: SearchResult, b: SearchResult): number {
  if (a.type !== b.type) return a.type === "station" ? -1 : 1;
  if (a.type === "station" && b.type === "station") {
    return a.node.name.localeCompare(b.node.name, "ko");
  }
  if (a.type === "route" && b.type === "route") {
    return a.route.shortName.localeCompare(b.route.shortName, "ko");
  }
  return 0;
}