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
    description: "통영·광양·하동·남원",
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
    status: "planned",
    description: "전역 역·분기·단락선 (OSM·공공데이터)",
  },
];

/** 코레일 전역 대비 대략적 완성도 (역·노선 기준 추정) */
export const NATIONWIDE_COVERAGE_PCT = 48;

export function networkStats(network: RailNetwork) {
  const hs = network.routes.filter((r) => r.serviceTier === "high-speed");
  const conv = network.routes.filter((r) => r.serviceTier === "conventional");
  const used = new Set(network.routes.flatMap((r) => r.nodeIds));
  return {
    stationCount: network.nodes.filter((n) => used.has(n.id)).length,
    routeCount: network.routes.length,
    highSpeedRoutes: hs.length,
    conventionalRoutes: conv.length,
    coveragePct: NATIONWIDE_COVERAGE_PCT,
  };
}