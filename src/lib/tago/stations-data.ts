import tagoDoc from "../../../data/reference/korail-tago-stations.json";

export type TagoStationRow = {
  nodeId: string;
  name: string;
  cityCode: string;
  cityName?: string;
  stationId: string | null;
};

const rows = (tagoDoc as { stations: TagoStationRow[] }).stations;

function norm(s: string): string {
  return s.replace(/\s/g, "").toLowerCase();
}

export function allTagoStations(): TagoStationRow[] {
  return rows;
}

export function searchTagoStations(query: string, limit = 16): TagoStationRow[] {
  const q = norm(query.trim());
  if (q.length < 1) return [];
  const scored: { row: TagoStationRow; score: number }[] = [];
  for (const row of rows) {
    const n = norm(row.name);
    let score = 0;
    if (n === q) score = 100;
    else if (n.startsWith(q)) score = 80;
    else if (n.includes(q)) score = 50;
    else continue;
    scored.push({ row, score });
  }
  scored.sort(
    (a, b) => b.score - a.score || a.row.name.localeCompare(b.row.name, "ko"),
  );
  return scored.slice(0, limit).map((s) => s.row);
}

export function tagoStationByNodeId(nodeId: string): TagoStationRow | undefined {
  return rows.find((r) => r.nodeId === nodeId);
}

export function tagoStationByOpenRailId(
  stationId: string,
): TagoStationRow | undefined {
  return rows.find((r) => r.stationId === stationId);
}