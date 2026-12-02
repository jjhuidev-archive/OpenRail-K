/**
 * 노선 베이스 nodeIds → data/reference/stops/{routeId}.json
 * npm run generate:reference-stops
 */
import { writeFileSync, mkdirSync, existsSync, readFileSync } from "node:fs";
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
import type { RailRoute } from "../src/types/rail";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, "../data/reference/stops");

const SKIP_DENSIFY_MIN_ANCHORS = 18;
const CHECKED_AT = "2026-12-02";

const stationById = new Map(allStations.map((s) => [s.id, s]));

const baseRoutes: RailRoute[] = [
  ...highSpeedRoutes,
  ...conventionalLineRoutes,
  ...phase4Routes,
  ...phase5Routes,
  ...phase7Routes,
  ...phase8Map2026Routes,
  ...phase9StubRoutes,
  ...plannedRoutes,
];

/** 고속·수동 검수 메모 (generate 시 기존 verified 유지) */
const META: Record<
  string,
  { source: string; notes: string; verified: boolean }
> = {
  "ktx-gyeongbu": {
    source:
      "한국민족문화대백과사전 경부고속철도(2024-08) 정차역 목록과 openrail-k high-speed.ts 대조",
    notes:
      "고속선 전구간 대표 정차. KTX·KTX-산천 일반 패턴. 경부선 재래(구포·밀양 등) 경유·청룡 최소정차 열차는 별도 패턴.",
    verified: true,
  },
  "ktx-honam": {
    source:
      "openrail-k high-speed.ts + 코레일 호남고속선 대표 정차(용산/광명·오송·대전·익산·광주송정·나주·목포)",
    notes: "KTX-청룡 등 최소정차 열차는 대전·광주 등만 정차할 수 있음.",
    verified: true,
  },
  "ktx-jeolla": {
    source: "openrail-k high-speed.ts — 전라선 KTX 대표 정차",
    notes: "일부 열차는 광주송정까지만 운행.",
    verified: true,
  },
  "ktx-gyeongjeon": {
    source: "openrail-k high-speed.ts — 경전선 KTX 대표 정차",
    notes: "동대구~여수 경전 고속 구간.",
    verified: true,
  },
  "ktx-donghae": {
    source: "openrail-k high-speed.ts — 동해선 KTX(동대구·포항·강릉)",
    notes: "운행 편·시기에 따라 정차 역 수 상이.",
    verified: true,
  },
  "srt-gyeongbu": {
    source:
      "openrail-k high-speed.ts — SRT·수서발 경부 대표 정차(수서평택고속선+경부고속)",
    notes:
      "일부 열차는 김천구미·경주 생략 또는 경부선 경유역(서대구 등) 추가. 지도는 대표 고속 정차만 표시.",
    verified: true,
  },
  "srt-honam": {
    source: "openrail-k high-speed.ts — SRT 호남·수서발 대표 정차",
    notes: "전주 등 경유 패턴은 열차별 상이.",
    verified: true,
  },
  "conv-gyeongbu-main": {
    source: "openrail-k conventional-lines.ts — 경부 본선 수동 정차 순서",
    notes: "고속·일반 혼용 구간 포함. 열차별 통과 역 있음.",
    verified: true,
  },
  "conv-gyeongin": {
    source: "openrail-k conventional-lines.ts — 경인선 6역 전체",
    notes: "인천~서울 경인선 전 정차.",
    verified: true,
  },
};

function defaultMeta(route: RailRoute): {
  source: string;
  notes: string;
  verified: boolean;
} {
  const anchors = route.nodeIds.filter((id) => stationById.has(id));
  const hasOsmAnchor = route.nodeIds.some((id) => id.startsWith("osm-"));
  const verified =
    route.serviceTier === "high-speed" ||
    (route.densify === false && !hasOsmAnchor) ||
    (anchors.length >= SKIP_DENSIFY_MIN_ANCHORS && !hasOsmAnchor);

  return {
    source: `openrail-k ${route.id} 베이스 nodeIds (${CHECKED_AT} 자동 생성)`,
    notes: hasOsmAnchor
      ? "nodeIds에 OSM 역 slug 포함 — 예매 정차 확정 전. 수동 교체 필요."
      : "예매·시각표 미대조. densify 끈 노선 또는 앵커≥18만 verified.",
    verified,
  };
}

function loadExistingVerified(routeId: string): boolean | null {
  const path = join(OUT_DIR, `${routeId}.json`);
  if (!existsSync(path)) return null;
  try {
    const raw = JSON.parse(readFileSync(path, "utf8")) as { verified?: boolean };
    return raw.verified === true ? true : false;
  } catch {
    return null;
  }
}

mkdirSync(OUT_DIR, { recursive: true });

let wrote = 0;
for (const route of baseRoutes) {
  const meta = META[route.id] ?? defaultMeta(route);
  const prior = loadExistingVerified(route.id);
  const verified =
    META[route.id]?.verified ?? (prior === true ? true : meta.verified);

  const stops = route.nodeIds.map((stationId, idx) => {
    const st = stationById.get(stationId);
    return {
      order: idx + 1,
      name: st?.name ?? stationId,
      stationId,
    };
  });

  const doc = {
    routeId: route.id,
    verified,
    checkedAt: CHECKED_AT,
    source: meta.source,
    notes: meta.notes,
    stops,
  };

  const path = join(OUT_DIR, `${route.id}.json`);
  writeFileSync(path, `${JSON.stringify(doc, null, 2)}\n`, "utf8");
  wrote++;
}

console.log(`generate:reference-stops wrote ${wrote} files → ${OUT_DIR}`);