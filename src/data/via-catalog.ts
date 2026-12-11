import type { MapNode } from "@/types/rail";

/** 정차역이 아닌 노선 형상용 경유점 (WGS84) */
export const viaCatalog: Record<string, Omit<MapNode, "kind"> & { kind: "via" }> = {
  "via-pyeongtaek-bypass": {
    id: "via-pyeongtaek-bypass",
    name: "평택 우회",
    geo: { lat: 36.912, lng: 127.062 },
    kind: "via",
  },
  "via-chungju-corridor": {
    id: "via-chungju-corridor",
    name: "충주",
    geo: { lat: 36.981, lng: 127.929 },
    kind: "via",
  },
  "via-daegu-east": {
    id: "via-daegu-east",
    name: "대구 동측",
    geo: { lat: 35.92, lng: 128.72 },
    kind: "via",
  },
  "via-seohae-hongseong": {
    id: "via-seohae-hongseong",
    name: "서해 연안",
    geo: { lat: 36.655, lng: 126.635 },
    kind: "via",
  },
  /** 홍성~송산 해안 볼록(직선 비율 개선) */
  "via-seohae-bight": {
    id: "via-seohae-bight",
    name: "서해 만곡",
    geo: { lat: 36.628, lng: 126.642 },
    kind: "via",
  },
  "via-donghae-busan-coast": {
    id: "via-donghae-busan-coast",
    name: "해운대 연안",
    geo: { lat: 35.21, lng: 129.28 },
    kind: "via",
  },
  "via-coast-pohang": {
    id: "via-coast-pohang",
    name: "동해안",
    geo: { lat: 36.22, lng: 129.12 },
    kind: "via",
  },
  "via-honam-plateau": {
    id: "via-honam-plateau",
    name: "호남 고원",
    geo: { lat: 35.55, lng: 127.05 },
    kind: "via",
  },
  "via-gangneung-jejin": {
    id: "via-gangneung-jejin",
    name: "고성 해안",
    geo: { lat: 38.05, lng: 128.62 },
    kind: "via",
  },
  /** 강릉~제진(공사) 동해안 계획 연안 */
  "via-gangneung-coast-north": {
    id: "via-gangneung-coast-north",
    name: "강릉 북해안",
    geo: { lat: 37.88, lng: 128.84 },
    kind: "via",
  },
  "via-gangneung-coast-mid": {
    id: "via-gangneung-coast-mid",
    name: "동해 중부 연안",
    geo: { lat: 37.98, lng: 128.74 },
    kind: "via",
  },
  "via-jejin-approach": {
    id: "via-jejin-approach",
    name: "제진 접근",
    geo: { lat: 38.18, lng: 128.58 },
    kind: "via",
  },
  "via-chuncheon-sokcho": {
    id: "via-chuncheon-sokcho",
    name: "강원 동해",
    geo: { lat: 38.12, lng: 128.52 },
    kind: "via",
  },
  "via-chuncheon-sokcho-ridge": {
    id: "via-chuncheon-sokcho-ridge",
    name: "속초 접근",
    geo: { lat: 38.18, lng: 128.58 },
    kind: "via",
  },
  /** 동해선 해안(흥부~삼척) 그래프 단절 구간 */
  "via-donghae-imwon-coast": {
    id: "via-donghae-imwon-coast",
    name: "임원 해안",
    geo: { lat: 37.248, lng: 129.318 },
    kind: "via",
  },
  "via-donghae-geundeok-pass": {
    id: "via-donghae-geundeok-pass",
    name: "근덕 고개",
    geo: { lat: 37.355, lng: 129.218 },
    kind: "via",
  },
  /** 수인선: 인천역(VWorld) ↔ 서해안 OSM 그래프 접합 (~120m 단절) */
  "via-su-in-incheon-join": {
    id: "via-su-in-incheon-join",
    name: "수인 인천 접합",
    geo: { lat: 37.4335394, lng: 126.6482627 },
    kind: "via",
  },
  /** 남부내륙철도(공사) 형상 — 기존 운영선 스냅 혼선 방지 */
  "via-nambu-seongju-corridor": {
    id: "via-nambu-seongju-corridor",
    name: "남부내륙 북부",
    geo: { lat: 36.02, lng: 128.28 },
    kind: "via",
  },
  "via-nambu-hapcheon-corridor": {
    id: "via-nambu-hapcheon-corridor",
    name: "남부내륙 중부",
    geo: { lat: 35.75, lng: 128.12 },
    kind: "via",
  },
  "via-nambu-goseong-corridor": {
    id: "via-nambu-goseong-corridor",
    name: "남부내륙 남부",
    geo: { lat: 35.05, lng: 128.18 },
    kind: "via",
  },
  "via-nambu-geoje-corridor": {
    id: "via-nambu-geoje-corridor",
    name: "거제 해저",
    geo: { lat: 34.85, lng: 128.55 },
    kind: "via",
  },
  /** 경부선 김천역 북측 경북선 분기 */
  "via-gyeongbuk-gimcheon-jct": {
    id: "via-gyeongbuk-gimcheon-jct",
    name: "김천 경북선 분기",
    geo: { lat: 36.152, lng: 128.128 },
    kind: "via",
  },
  /** 중앙선 영주~안동 (2021 이설 구간) */
  "via-gyeongbuk-yeongju-andong": {
    id: "via-gyeongbuk-yeongju-andong",
    name: "영주~안동",
    geo: { lat: 36.68, lng: 128.66 },
    kind: "via",
  },
  /** 김제분기~부안 지선 (호남 본선과 분리) */
  "via-gimje-buan-rail": {
    id: "via-gimje-buan-rail",
    name: "김제~부안",
    geo: { lat: 35.772, lng: 126.802 },
    kind: "via",
  },
  /** 부안~고창 연장 */
  "via-buan-gochang-rail": {
    id: "via-buan-gochang-rail",
    name: "부안~고창",
    geo: { lat: 35.582, lng: 126.718 },
    kind: "via",
  },
  /** 보성~고흥 지선 (경전선 보성송정 이후) */
  "via-boseong-goheung-rail": {
    id: "via-boseong-goheung-rail",
    name: "보성~고흥",
    geo: { lat: 34.705, lng: 127.42 },
    kind: "via",
  },
  /** 서해선 홍성역 인접 선로 (OSM 스냅 앵커) */
  "via-hongseong-seohae-rail": {
    id: "via-hongseong-seohae-rail",
    name: "홍성(선로)",
    geo: { lat: 36.6006032, lng: 126.6808416 },
    kind: "via",
  },
  /** 경부선 전의(선로 스냅) */
  "via-jeonui-rail": {
    id: "via-jeonui-rail",
    name: "전의(선로)",
    geo: { lat: 36.2228723, lng: 127.2254316 },
    kind: "via",
  },
  /** 서해선 송산 접근 */
  "via-seohae-songsan-approach": {
    id: "via-seohae-songsan-approach",
    name: "송산 접근",
    geo: { lat: 36.7142, lng: 126.7325 },
    kind: "via",
  },
};