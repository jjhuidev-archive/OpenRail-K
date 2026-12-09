import { st } from "./helpers";

/** 3단계: 호남·전라·강원·동해 */
export const phase3HonamGangwonStations = [
  st("jeongeup", "정읍", 35.575773, 126.841917, "major"),
  /** 충남순환·호남 스냅 path 공통 앵커(순환선 정차 위치) */
  st("nonsan", "논산", 36.195597, 127.078485, "major"),
  st("gangjin", "강진", 34.642222, 126.767222, "stop"),
  /** 계획(우주선철도) — 기존 경전 지선 역 아님. 노선 nodeIds 미사용 */
  st("goheung", "고흥(계획)", 34.611111, 127.283333, "stop"),
  /** KRIC 보성역(경전선) */
  st("boseong", "보성", 34.76862, 127.080168, "stop"),
  st("jecheon", "제천", 37.127541, 128.207352, "major"),
  st("danyang", "단양", 36.973247, 128.343701, "stop"),
  st("taebaek", "태백", 37.164457, 128.989784, "terminal"),
  st("yeongju", "영주", 36.805278, 128.628056, "major"),
  st("andong", "안동", 36.562050, 128.731023, "major"),
  st("yeongcheon", "영천", 35.959045, 128.938891, "stop"),
  st("samcheok", "삼척", 37.4298811, 129.1785881, "terminal"),
  /** 시각표 「순천(중앙)」— 전라선 성산역 인근 */
  st("suncheon-jungang", "순천(중앙)", 34.924625, 127.545911, "stop"),
  st("yeongdong", "영동", 36.176417, 127.778359, "stop"),
  /** 장항선 주포역 — 역사 표기 「보령」 */
  st("boryeong", "보령", 36.411068, 126.571811, "major"),
  st("daecheon", "대천", 36.341639, 126.586405, "major"),
  st("hongseong", "홍성", 36.600582, 126.680866, "major"),
  st("janghang", "장항", 36.039784, 126.71496, "major"),
];