/**
 * 스냅 경로 지도 품질 — 구간 최대 길이·직선 fallback 의심
 * npm run report:path-quality
 */
import snapped from "../src/data/routes/snapped-paths.json";
import { allRoutes } from "../src/data/routes";

const snappedByRouteId = snapped as unknown as Record<string, [number, number][]>;

function haversineKm(a: [number, number], b: [number, number]): number {
  const R = 6371;
  const [lng1, lat1] = a;
  const [lng2, lat2] = b;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

function maxSegmentKm(path: [number, number][]): number {
  let max = 0;
  for (let i = 0; i < path.length - 1; i++) {
    max = Math.max(max, haversineKm(path[i], path[i + 1]));
  }
  return max;
}

function countSegmentsOver(path: [number, number][], km: number): number {
  let n = 0;
  for (let i = 0; i < path.length - 1; i++) {
    if (haversineKm(path[i], path[i + 1]) > km) n++;
  }
  return n;
}

const rows = allRoutes.map((route) => {
  const path = snappedByRouteId[route.id];
  if (!path?.length) {
    return { id: route.id, pts: 0, maxKm: 0, over3: 0, over5: 0 };
  }
  return {
    id: route.id,
    pts: path.length,
    maxKm: maxSegmentKm(path),
    over3: countSegmentsOver(path, 3),
    over5: countSegmentsOver(path, 5),
  };
});

rows.sort((a, b) => b.maxKm - a.maxKm);

console.log("=== path quality (max segment km) ===\n");
for (const r of rows) {
  if (r.maxKm < 3) continue;
  console.log(
    `${r.id}: max ${r.maxKm.toFixed(2)} km · >3km×${r.over3} · >5km×${r.over5} · ${r.pts}pts`,
  );
}

const bad8 = rows.filter((r) => r.maxKm > 8);
console.log(`\n>8 km: ${bad8.length}/${rows.length}`);
const bad3 = rows.filter((r) => r.maxKm > 3);
console.log(`>3 km: ${bad3.length}/${rows.length}`);