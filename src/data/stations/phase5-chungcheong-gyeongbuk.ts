import { st } from "./helpers";

/** 5단계: 충청·경북 내륙 */
export const phase5ChungcheongGyeongbukStations = [
  st("cheongju", "청주", 36.647141, 127.392311, "major"),
  st("chungju", "충주", 36.975991, 127.909171, "major"),
  /** 충북선 오근장(표기 「오근」) */
  st("ogwon", "오근장", 36.700096, 127.478596, "stop"),
  st("goesan", "괴산", 36.815278, 127.784722, "major"),
  st("boeun", "보은", 36.493056, 127.730556, "stop"),
  st("yeongdong", "영동", 36.176417, 127.778359, "stop"),
  st("gyeongsan", "경산", 35.819315, 128.727547, "major"),
  st("uiseong", "의성", 36.35336, 128.693128, "stop"),
  st("gimcheon", "김천", 36.139303, 128.114872, "major"),
  /** 경북선(김천~영주) — 역사 좌표(위키·KRIC) */
  st("oksan", "옥산", 36.283291, 128.095064, "stop"),
  st("cheongni-gyeongbuk", "청리", 36.338832, 128.128361, "stop"),
  st("hamchang", "함창", 36.569871, 128.174674, "stop"),
  st("jeomchon", "점촌", 36.595544, 128.203253, "major"),
  st("yonggung", "용궁", 36.606820, 128.272788, "stop"),
  st("gaepo", "개포", 36.627125, 128.328868, "stop"),
  st("yecheon", "예천", 36.649025, 128.453983, "major"),
  st("sangju", "상주", 36.419172, 128.166902, "major"),
  /** 중부내륙선 종점(2024~) — slug mun-gyul 유지 */
  st("mun-gyul", "문경", 36.717939, 128.109184, "major"),
  st("yeongju-jungang", "영주(중앙)", 36.805278, 128.628056, "stop"),
  /** 김제분기~서해 지선 스냅 앵커(OSM 역사 대비 남쪽 선로) */
  st("buan", "부안", 35.645667, 126.724453, "major"),
  st("gochang", "고창", 35.42075, 126.778163, "major"),
  st("gimje", "김제", 35.793504, 126.903712, "major"),
];