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
  st("gyeongsan", "경산", 35.817781, 128.728415, "major"),
  st("uiseong", "의성", 36.35336, 128.693128, "stop"),
  st("gimcheon", "김천", 36.139722, 128.114167, "major"),
  st("sangju", "상주", 36.419172, 128.166902, "major"),
  /** 중부내륙선 종점(2024~) — slug mun-gyul 유지 */
  st("mun-gyul", "문경", 36.71972, 128.11083, "major"),
  st("yeongju-jungang", "영주(중앙)", 36.805278, 128.628056, "stop"),
  st("buan", "부안", 35.730556, 126.733056, "major"),
  st("gochang", "고창", 35.433333, 126.701389, "major"),
  st("gimje", "김제", 35.793162, 126.904218, "major"),
];