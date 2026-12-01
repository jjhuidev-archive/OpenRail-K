#!/usr/bin/env node
/**
 * 지역별 OSM 코레일 승강장 → src/data/generated/korail-stations.json
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, "../src/data/generated/korail-stations.json");
const REGIONS = [
  { name: "capital", bbox: [37.25, 126.65, 37.85, 127.55] },
  { name: "chungcheong-w", bbox: [36.0, 126.8, 36.6, 127.4] },
  { name: "chungcheong-e", bbox: [36.0, 127.4, 37.2, 127.9] },
  { name: "honam-w", bbox: [34.5, 126.0, 35.4, 127.0] },
  { name: "honam-e", bbox: [35.4, 126.5, 36.2, 127.8] },
  { name: "yeongnam-w", bbox: [34.8, 127.5, 35.7, 128.6] },
  { name: "yeongnam-e", bbox: [35.5, 128.4, 36.5, 129.6] },
  { name: "gangwon-s", bbox: [37.0, 127.4, 37.9, 128.6] },
  { name: "gangwon-nw", bbox: [37.8, 128.0, 38.2, 128.55] },
  { name: "gangwon-ne", bbox: [37.95, 128.45, 38.6, 129.0] },
];

const ENDPOINTS = [
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

const forceRegions = new Set(
  process.argv
    .filter((a) => a.startsWith("--force="))
    .flatMap((a) => a.slice("--force=".length).split(",").filter(Boolean)),
);

function query(bbox) {
  const [s, w, n, e] = bbox;
  return `[out:json][timeout:55];
(
  node["railway"~"^(station|halt)$"](${s},${w},${n},${e});
  node["railway"="stop"]["train"="yes"](${s},${w},${n},${e});
);
out body;`;
}

function slugId(name) {
  return (
    name
      .trim()
      .replace(/\s+/g, "-")
      .replace(/[()（）]/g, "")
      .replace(/[^\p{L}\p{N}-]/gu, "")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase() || "station"
  );
}

function isKorailPassenger(tags) {
  if (!tags) return false;
  if (tags.train === "no") return false;
  if (tags.subway === "yes" || tags.station === "subway") return false;
  if (tags.light_rail === "yes") return false;
  const net = `${tags.network ?? ""} ${tags["network:en"] ?? ""}`.toLowerCase();
  if (net.includes("전철") || net.includes("subway") || net.includes("metro")) {
    return false;
  }
  const op = `${tags.operator ?? ""} ${tags["operator:en"] ?? ""} ${tags["operator:ko"] ?? ""}`.toLowerCase();
  if (
    op.includes("서울교통") ||
    op.includes("seoul metro") ||
    op.includes("인천교통") ||
    op.includes("부산교통") ||
    op.includes("대구교통") ||
    op.includes("광주교통")
  ) {
    return false;
  }
  const isKorail =
    tags["operator:wikidata"] === "Q18169" ||
    op.includes("korail") ||
    op.includes("한국철도");
  if (isKorail) return true;
  if (op.includes("공항철도") || op.includes("arex") || op.includes("airport")) {
    return true;
  }
  return false;
}

function stationKind(tags, name) {
  if (tags.station === "subway") return "stop";
  const terminals = ["서울", "부산", "인천", "광주", "대전", "대구", "동대구", "목포", "여수", "여수엑스포", "춘천", "태백", "삼척", "강릉", "포항", "제천", "청주", "수서", "용산"];
  if (terminals.some((t) => name === t || name.startsWith(t))) return "terminal";
  if (name.endsWith("역")) return "stop";
  const majorHints = ["구", "시", "본", "신", "동", "서", "남", "북"];
  if (majorHints.some((h) => name.includes(h)) && name.length <= 4) return "major";
  return "stop";
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

const existing = existsSync(OUT)
  ? JSON.parse(readFileSync(OUT, "utf8"))
  : { version: 1, stations: [] };
const byId = new Map(existing.stations.map((s) => [s.id, s]));
let regionsDone = new Set(existing.regionsDone ?? []);
/** @deprecated 이전 단일 bbox — 재수집을 위해 분할됨 */
if (regionsDone.has("gangwon-n")) {
  regionsDone.delete("gangwon-n");
}

for (const region of REGIONS) {
  if (forceRegions.has(region.name)) regionsDone.delete(region.name);
  if (regionsDone.has(region.name)) {
    console.log(`Skip ${region.name}`);
    continue;
  }
  let ok = false;
  for (let attempt = 0; attempt < 8 && !ok; attempt++) {
    const endpoint = ENDPOINTS[attempt % ENDPOINTS.length];
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "User-Agent": "openrail-k/0.1", "Content-Type": "text/plain" },
        body: query(region.bbox),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.remark && String(data.remark).includes("runtime error")) {
        throw new Error(String(data.remark).slice(0, 120));
      }
      const rawNodes = (data.elements ?? []).filter(
        (el) => el.type === "node" && el.lat != null && el.lon != null,
      );
      let added = 0;
      for (const el of rawNodes) {
        if (el.type !== "node" || !el.lat || !el.lon) continue;
        const tags = el.tags ?? {};
        if (!isKorailPassenger(tags)) continue;
        const name = tags["name:ko"] || tags.name;
        if (!name || /[A-Za-z]{4,}/.test(name) && !/[\u3130-\u318F\uAC00-\uD7AF]/.test(name)) continue;
        const baseId = slugId(name);
        let id = baseId;
        let n = 2;
        while (byId.has(id) && byId.get(id).osmId !== el.id) {
          id = `${baseId}-${n++}`;
        }
        if (byId.has(id)) continue;
        const kind = stationKind(tags, name);
        byId.set(id, {
          id,
          name,
          geo: { lat: el.lat, lng: el.lon },
          kind,
          osmId: el.id,
          region: region.name,
        });
        added++;
      }
      regionsDone.add(region.name);
      ok = true;
      console.log(
        `${region.name}: OSM ${rawNodes.length} · korail +${added} (total ${byId.size})`,
      );
    } catch (err) {
      console.warn(`${region.name} attempt ${attempt + 1}: ${err.message}`);
      await sleep(Math.min(60_000, 5000 * 2 ** attempt));
    }
  }
  if (!ok) {
    console.error(
      `Failed ${region.name} — 나중에 재시도: npm run ingest:osm-stations -- --force=${region.name}`,
    );
  }

  mkdirSync(dirname(OUT), { recursive: true });
  const stations = [...byId.values()].sort((a, b) => a.name.localeCompare(b.name, "ko"));
  writeFileSync(
    OUT,
    JSON.stringify(
      {
        version: 1,
        fetchedAt: new Date().toISOString(),
        regionsDone: [...regionsDone],
        stations,
      },
      null,
      2,
    ),
  );
}

const stations = [...byId.values()].sort((a, b) => a.name.localeCompare(b.name, "ko"));
console.log(`Wrote ${stations.length} stations → ${OUT}`);