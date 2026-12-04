import launchLines from "../../data/reference/lines.json";
import convGyeongbuMain from "../../data/reference/stops/conv-gyeongbu-main.json";
import convDonghaeCoast from "../../data/reference/stops/conv-donghae-coast.json";
import ktxGyeongbu from "../../data/reference/stops/ktx-gyeongbu.json";
import plannedGangneungJejin from "../../data/reference/stops/planned-gangneung-jejin.json";
import plannedNambuInland from "../../data/reference/stops/planned-nambu-inland.json";

type StopRef = { verified?: boolean };

const verifiedByRouteId: Record<string, StopRef> = {
  "conv-gyeongbu-main": convGyeongbuMain,
  "conv-donghae-coast": convDonghaeCoast,
  "ktx-gyeongbu": ktxGyeongbu,
  "planned-gangneung-jejin": plannedGangneungJejin,
  "planned-nambu-inland": plannedNambuInland,
};

export type LaunchGateStatus = {
  launchVersion: string;
  verifiedCount: number;
  totalCount: number;
  isOpen: boolean;
};

/** lines.json 런칭 노선 reference `verified` 집계 — 전역 오픈 문구 게이트 */
export function getLaunchGateStatus(): LaunchGateStatus {
  const lines = launchLines.lines;
  const verifiedCount = lines.filter(
    (line) => verifiedByRouteId[line.routeId]?.verified === true,
  ).length;
  return {
    launchVersion: launchLines.launchVersion,
    verifiedCount,
    totalCount: lines.length,
    isOpen: verifiedCount === lines.length && lines.length > 0,
  };
}

export function launchGateTagline(status: LaunchGateStatus): string {
  if (status.isOpen) {
    const mapDate = status.launchVersion.replace(/-korail-map$/, "");
    return `코레일 ${mapDate} 노선도 기준 · 런칭 노선 검수 완료`;
  }
  return `데이터 검수 중 (${status.verifiedCount}/${status.totalCount}) · 노선 강조 · 역 검색`;
}