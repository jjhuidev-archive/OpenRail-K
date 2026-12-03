import type { RailNetwork } from "@/types/rail";

export type PhaseStatus = "done" | "active" | "planned";

export type ExpansionPhase = {
  id: number;
  name: string;
  status: PhaseStatus;
  description: string;
};

export const EXPANSION_PHASES: ExpansionPhase[] = [
  {
    id: 1,
    name: "고속철 (KTX·SRT)",
    status: "done",
    description: "고속철 7노선",
  },
  {
    id: 2,
    name: "일반 간선 뼈대",
    status: "done",
    description: "중앙·경춘·영동 등",
  },
  {
    id: 3,
    name: "경부·수도·호남·강원 본선",
    status: "done",
    description: "경부 소역·경인·경의중앙",
  },
  {
    id: 4,
    name: "경남·전남 지선",
    status: "done",
    description: "광양·하동·남원(가상 통영선 제거)",
  },
  {
    id: 5,
    name: "충청·경북 내륙",
    status: "done",
    description: "충북선·경산·전북서해",
  },
  {
    id: 6,
    name: "선로 백드롭",
    status: "done",
    description: "OSM 또는 망 데이터 기반 배경",
  },
  {
    id: 7,
    name: "소역·지선 세밀화",
    status: "done",
    description: "OSM 코레일 역·지선·노선 보강",
  },
  {
    id: 8,
    name: "2026 노선도 정합",
    status: "done",
    description: "동해·서해·광역·중부내륙·대경 13노선",
  },
  {
    id: 9,
    name: "간선 스텁·공사 구간",
    status: "done",
    description: "경원·경북·장항 보강, 강릉~제진 점선",
  },
];

/** 코레일 전역 역 수(약) 대비 사용 역 비율 상한 */
export const KORAIL_STATION_ESTIMATE = 620;

export function networkStats(network: RailNetwork) {
  const hs = network.routes.filter((r) => r.serviceTier === "high-speed");
  const conv = network.routes.filter((r) => r.serviceTier === "conventional");
  const used = new Set(network.routes.flatMap((r) => r.nodeIds));
  const phaseAllDone = EXPANSION_PHASES.every((p) => p.status === "done");
  const rawCoverage = Math.round((used.size / KORAIL_STATION_ESTIMATE) * 100);
  return {
    stationCount: network.nodes.filter((n) => used.has(n.id)).length,
    routeCount: network.routes.length,
    highSpeedRoutes: hs.length,
    conventionalRoutes: conv.length,
    coveragePct: phaseAllDone ? 100 : Math.min(100, rawCoverage),
  };
}