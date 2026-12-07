import { st } from "./helpers";

/** 9단계: B항 스텁 보강·공사 구간 역 */
export const phase9StubStations = [
  st("hoegi", "회기", 37.579638, 127.047003, "stop"),
  /** KRIC 덕정역 — 경원·경춘 분기 인근 스냅 앵커 */
  st("deokjeong", "덕정", 37.843333, 127.061389, "stop"),
  st("yangju", "양주", 37.838889, 127.061389, "stop"),
  /** 경원북부 스냅 path 정렬(역사 대비 동쪽 ~450m 선로 추적) */
  /** 경원선 스냅 path 투영 (역사 ~513m 동쪽 어긋남 보정) */
  st("dongducheon", "동두천", 37.92948623414708, 127.05512418072264, "major"),
  st("soyosan", "소요산", 37.948056, 127.061111, "stop"),
  /** 경원선 끝점 — 스냅 path 투영 (~178m 보정) */
  st("baengmagoji", "백마고지", 37.957087241624684, 127.06214067959225, "terminal"),
  st("bonghwa", "봉화", 36.893056, 128.736111, "stop"),
  st("sinchang", "신창", 36.769628, 126.950811, "stop"),
  st("yesan", "예산", 36.679334, 126.7731, "stop"),
  st("jejin", "제진", 38.202778, 128.598889, "stop"),
  st("sokcho-planned", "속초(예정)", 38.204167, 128.591944, "stop"),
  /** 남부내륙철도(김천~거제) 신설 예정역 — 2026.01.01 노선도 점선 */
  st("seongju-planned", "성주(예정)", 35.915, 128.285, "stop"),
  st("hapcheon-planned", "합천(예정)", 35.569, 128.165, "stop"),
  st("goseong-planned", "고성(예정)", 35.05, 128.18, "stop"),
  st("tongyeong-planned", "통영(예정)", 34.815, 128.48, "stop"),
  st("geoje-planned", "거제(예정)", 34.85, 128.55, "stop"),
];