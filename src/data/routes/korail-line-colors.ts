/**
 * 한국철도 철도노선도(2026.1.1) 기준 표시 색상.
 * 고속열차 운행구간: 적색, 복선 간선: 청색, 지선·단선: 옅은 청색.
 */

/** 고속열차(KTX) 운행구간 */
export const KORAIL_HSR_COLOR = "#E00010";

/** SRT (수서평택·분리 표시) */
export const KORAIL_SRT_COLOR = "#A50034";

/** 복선 간선 */
export const KORAIL_DOUBLE_TRACK = "#004898";

/** 단선·지선 */
export const KORAIL_SINGLE_TRACK = "#0078C0";

/** 노선 id별 색 (석·도 예시 맵과 동일 계열) */
const BY_ROUTE_ID: Record<string, string> = {
  "conv-gyeongbu-main": "#004898",
  "conv-gyeongin": "#0050A0",
  "conv-gyeongui-jungang": "#77C4A3",
  "conv-gyeongchun": "#E4002B",
  "conv-gyeongwon-north": "#004898",
  "conv-jungang": "#F68B1F",
  "conv-yeongdong": "#004898",
  "conv-honam": "#00A04A",
  "conv-jeolla": "#00875A",
  "conv-gyeongbuk": "#004898",
  "conv-jungang-yeongju-andong": "#77C4A3",
  "conv-gyeongjeon": "#C8D600",
  "conv-samcheok": "#004898",
  "conv-janghang": "#004898",
  "conv-bundang": "#F5A200",
  "conv-chungbuk": "#004898",
};

/** 단선·지선 (4~5단계 확장 노선) */
const BRANCH_ROUTE_IDS: ReadonlySet<string> = new Set([
  "conv-gwangyang",
  "conv-hadong",
  "conv-honam-branch",
  "conv-namwon",
  "conv-daegaya",
  "conv-gyeongsan",
  "conv-honam-west",
  "conv-chungnam-loop",
  "conv-donghae-busan",
  "conv-donghae-coast",
  "conv-gyeonggang-yeoju",
  "conv-gumi-pohang",
  "conv-seohae-daegok-wonsi",
  "conv-seohae-wonsi-ilsan",
  "conv-seohae-hongseong",
  "conv-ilsan",
  "conv-gwacheon",
  "conv-jungbu-naeryuk",
  "conv-daegyeong",
  "conv-gyeongwon-south",
  "conv-jungang-yeongju-andong",
  "conv-samcheok",
  "conv-jeongseon",
  "conv-ganggyeong",
  "conv-mangwoo",
  "planned-gangneung-jejin",
  "planned-chuncheon-sokcho",
  "planned-nambu-inland",
]);

export type TrackClass = "high-speed" | "double" | "single";

export function trackClassForRoute(
  id: string,
  serviceTier: "high-speed" | "conventional",
): TrackClass {
  if (serviceTier === "high-speed") return "high-speed";
  if (BRANCH_ROUTE_IDS.has(id)) return "single";
  return "double";
}

export function conventionalLineColor(id: string, shortName: string): string {
  if (BY_ROUTE_ID[id]) return BY_ROUTE_ID[id];

  if (shortName.includes("경의") || shortName.includes("중앙")) {
    return "#77C4A3";
  }
  if (shortName.includes("경춘")) return "#E4002B";
  if (shortName.includes("호남")) return "#00A04A";
  if (shortName.includes("전라")) return "#00875A";
  if (shortName.includes("경전")) return "#C8D600";
  if (shortName.includes("분당")) return "#F5A200";

  return BRANCH_ROUTE_IDS.has(id)
    ? KORAIL_SINGLE_TRACK
    : KORAIL_DOUBLE_TRACK;
}

export function highSpeedLineColor(operator: "korail" | "sr"): string {
  return operator === "sr" ? KORAIL_SRT_COLOR : KORAIL_HSR_COLOR;
}

/** 지도 선 색: 고속은 코레일 노선도 적색, UI·범례는 route.color */
export function routeMapLineColor(route: {
  color: string;
  serviceTier: "high-speed" | "conventional";
  operator: "korail" | "sr";
}): string {
  if (route.serviceTier === "high-speed") {
    return highSpeedLineColor(route.operator);
  }
  return route.color;
}