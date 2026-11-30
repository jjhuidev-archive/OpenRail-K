export type MapTheme = "light" | "dark";

export const MAP_STYLE_URLS: Record<MapTheme, string> = {
  /** Positron은 거의 흰색 — Voyager가 육지·도로가 잘 보임 */
  light: "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json",
  dark: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
};