/** 남한(제주 포함) 패닝·뷰 제한 — MapLibre `maxBounds` [서남, 북동] */
export const KOREA_MAX_BOUNDS: [[number, number], [number, number]] = [
  [124.0, 32.95],
  [132.15, 39.05],
];

/** 이 줌 이하로 축소되지 않음 (세계/동아시아 전체로 이탈 방지) */
export const KOREA_MIN_ZOOM = 5.5;

export const KOREA_MAX_ZOOM = 18;

/** MapLibre `localIdeographFontFamily` — 역명 한글 렌더 */
export const MAP_LOCAL_IDEOGRAPH_FONTS =
  "'Pretendard', 'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans KR', sans-serif";