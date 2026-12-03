import { st } from "./helpers";

/** 9단계: B항 스텁 보강·공사 구간 역 */
export const phase9StubStations = [
  st("hoegi", "회기", 37.5803, 127.0461, "stop"),
  st("yangju", "양주", 37.838889, 127.061389, "stop"),
  st("dongducheon", "동두천", 37.928889, 127.055833, "major"),
  st("soyosan", "소요산", 37.948056, 127.061111, "stop"),
  st("baengmagoji", "백마고지", 37.956944, 127.064167, "terminal"),
  st("bonghwa", "봉화", 36.893056, 128.736111, "stop"),
  st("sinchang", "신창", 36.613056, 127.234722, "stop"),
  st("yesan", "예산", 36.681667, 126.773056, "stop"),
  st("jejin", "제진", 38.202778, 128.598889, "stop"),
  st("sokcho-planned", "속초(예정)", 38.204167, 128.591944, "stop"),
  /** 남부내륙철도(김천~거제) 신설 예정역 — 2026.01.01 노선도 점선 */
  st("seongju-planned", "성주(예정)", 35.933, 128.295, "stop"),
  st("hapcheon-planned", "합천(예정)", 35.569, 128.165, "stop"),
  st("goseong-planned", "고성(예정)", 34.973, 128.323, "stop"),
  st("tongyeong-planned", "통영(예정)", 34.782, 128.395, "stop"),
  st("geoje-planned", "거제(예정)", 34.875, 128.692, "stop"),
];