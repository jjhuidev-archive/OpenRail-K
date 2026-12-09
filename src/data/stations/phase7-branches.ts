import { st } from "./helpers";

/** 7단계: 주요 지선·미반영 간선 소역 (수동 보강) */
export const phase7BranchStations = [
  /** 경의선 문산~임진강(운천) — 구정 slug는 역사 명칭 혼선 방지용 유지 */
  st("gujeong", "운천", 37.879685, 126.770181, "stop"),
  /** 경의선(서울~문산) — 좌표: korail-stations.json */
  st("paju", "파주", 37.8150577, 126.7924283, "stop"),
  st("wollong", "월롱", 37.796251, 126.7925749, "stop"),
  st("geumchon", "금촌", 37.7662332, 126.7745788, "stop"),
  st("geumneung", "금릉", 37.7518897, 126.7650266, "stop"),
  st("unjeong", "운정", 37.725329, 126.7670452, "stop"),
  st("yadang", "야당", 37.7129672, 126.7615226, "stop"),
  st("tanhyeon", "탄현", 37.6941052, 126.7610261, "stop"),
  st("pungsan", "풍산", 37.6723483, 126.7862433, "stop"),
  st("baengma", "백마", 37.6583299, 126.794475, "stop"),
  st("goksan", "곡산", 37.645746, 126.8018102, "stop"),
  st("neunggok", "능곡", 37.6189396, 126.8205157, "stop"),
  st("woljeong", "월정", 37.545545, 127.330327, "stop"),
  st("seowonju", "서원주", 37.3375, 127.918889, "stop"),
  st("manjong", "만종", 37.356399, 127.896913, "stop"),
  st("sillim", "신림", 37.484722, 126.929722, "stop"),
  /** 구 수인선 승강장 — OSM/VWorld 선로 앵커(스냅 path 정합) */
  st("suin-anjeong", "안정", 37.236073, 126.786849, "stop"),
  st("suin-inha", "인화", 37.299355, 126.78525, "stop"),
  st("suin-ora", "오라", 37.356885, 126.736598, "stop"),
  st("suin-wolgot", "월곶", 37.391875, 126.742697, "stop"),
  st("daegu-beomeo", "범어", 35.862778, 128.625278, "stop"),
  st("daegu-dongcheon", "동천", 35.880421, 128.629747, "stop"),
  st("pohang-yeongil", "영일", 36.010963, 129.377015, "stop"),
  st("pohang-heunghae", "흥해", 36.096885, 129.357631, "stop"),
  st("honam-hampyeong", "함평", 35.023917, 126.538829, "stop"),
  st("honam-muan", "무안", 34.990278, 126.473611, "stop"),
  st("honam-yeonggwang", "영광", 35.278056, 126.507222, "stop"),
  /** 시각표 오기 「구의」→ 중앙선 구리역(九里) */
  st("guri", "구리", 37.603209, 127.143307, "stop"),
  st("jungang-gunho", "군포", 37.353889, 126.948889, "stop"),
  st("jungang-yangwon", "양원", 37.606657, 127.108081, "stop"),
  st("jungang-yongmun", "용문", 37.482229, 127.59465, "stop"),
  st("taebaek-baejeon", "배전", 37.148517, 128.990282, "stop"),
  /** 태백선 창전 — VWorld/OSM 선로 앵커 */
  st("taebaek-changjeon", "창전", 37.142605, 128.995567, "stop"),
  /** 정선선(관광) — 역사 좌표(위키·KRIC) */
  st("baengnyeong-goji", "백룡가지", 37.170833, 128.976389, "stop"),
  st("gohan", "고한", 37.199561, 128.853005, "stop"),
  st("cheoram", "철암", 37.208056, 129.008889, "major"),
  st("jeungseon", "정선", 37.375556, 128.845833, "major"),
  st("auraji", "아우라지", 37.441667, 128.783333, "terminal"),
];