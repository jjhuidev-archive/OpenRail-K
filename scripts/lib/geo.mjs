const R = 6371;

export function toRad(deg) {
  return (deg * Math.PI) / 180;
}

export function haversineKm(a, b) {
  const [lng1, lat1] = a;
  const [lng2, lat2] = b;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export function interpolate(a, b, t) {
  const [lng1, lat1] = a;
  const [lng2, lat2] = b;
  return [lng1 + (lng2 - lng1) * t, lat1 + (lat2 - lat1) * t];
}

export function densifyPath(coords, stepKm = 8) {
  if (coords.length < 2) return coords;
  const out = [];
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

/** 대략 1.1m 격자 — 선로 그래프 정점 병합 */
export function nodeKey(lng, lat) {
  return `${Math.round(lng * 1e5)}:${Math.round(lat * 1e5)}`;
}