import { st } from "./helpers";

/** 4단계: 경남·전남 지선 */
export const phase4GyeongnamJeonnamStations = [
  st("tongyeong", "통영", 34.846389, 128.425278, "major"),
  st("gwangyang", "광양", 34.956555, 127.587714, "major"),
  st("hadong", "하동", 35.063889, 127.761667, "stop"),
  st("yeocheon", "여천", 34.779133, 127.664168, "major"),
  st("imsil", "임실", 35.632926, 127.289923, "stop"),
  st("osu-jeonnam", "오수", 35.515135, 127.32532, "stop"),
  st("namwon", "남원", 35.411283, 127.361381, "major"),
  st("hamyang", "함양", 35.513889, 127.676389, "stop"),
  st("hadong-sangju", "하동(상주)", 35.379722, 128.166944, "stop"),
  st("geochang", "거창", 35.681667, 128.489722, "stop"),
  st("munchon", "문천", 35.516667, 127.816667, "stop"),
  st("boseong-songjeong", "보성송정", 34.77865, 127.708786, "stop"),
  /** KRIC 근처 — 경전 스냅 path 투영(34.824125, 127.307308) */
  st("beolgyo", "벌교", 34.824125, 127.3073083, "stop"),
  /** 시각표 「구례」 — 전라선 구례구역(구례군 방향 입구) */
  st("guryegu", "구례구", 35.163456, 127.452654, "stop"),
  st("goksung", "곡성", 35.283659, 127.303702, "stop"),
];