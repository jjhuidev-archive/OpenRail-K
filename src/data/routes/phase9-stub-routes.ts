import { conventionalRoute } from "./helpers";

/** B항: 경원·경북·장항 본선 보강 (2026 노선도) */
export const phase9StubRoutes = [
  conventionalRoute(
    "conv-gyeongwon-south",
    "경원선(용산)",
    "경원남",
    ["yongsan", "suwon", "cheonan", "pyeongtaek-jije"],
    ["무궁화", "ITX"],
  ),
  conventionalRoute(
    "conv-gyeongwon-north",
    "경원선(청량리)",
    "경원",
    [
      "cheongnyangni",
      "hoegi",
      "osm-12518370670",
      "yangju",
      "dongducheon",
      "soyosan",
      "baengmagoji",
    ],
    ["무궁화", "ITX"],
  ),
  conventionalRoute(
    "conv-gyeongbuk",
    "경북선",
    "경북",
    ["gimcheon", "apbaek", "yeongju", "bonghwa", "andong"],
    ["무궁화", "ITX"],
  ),
  {
    ...conventionalRoute(
    "conv-janghang",
    "장항선",
    "장항",
    [
      "cheonan",
      "jochiwon",
      "sinchang",
      "onyang-oncheon",
      "yesan",
      "hongseong",
      "boryeong",
      "daecheon",
      "osm-10165830852",
      "janghang",
      "osm-368636646",
      "iksan",
    ],
    ["무궁화", "ITX"],
  ),
    densify: false,
  },
];