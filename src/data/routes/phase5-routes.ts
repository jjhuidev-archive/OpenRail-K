import { conventionalRoute } from "./helpers";

export const phase5Routes = [
  conventionalRoute(
    "conv-chungbuk",
    "충북선",
    "충북",
    ["jochiwon", "cheongju", "ogwon", "chungju", "jecheon"],
    ["무궁화", "ITX"],
  ),
  {
    ...conventionalRoute(
      "conv-daegaya",
      "중앙선(상주~동대구)",
      "상주",
      ["sangju", "uiseong", "dongdaegu"],
      ["무궁화", "ITX"],
    ),
    densify: false,
  },
  conventionalRoute(
    "conv-gyeongsan",
    "경산선",
    "경산",
    ["dongdaegu", "gyeongsan", "gyeongju"],
    ["무궁화"],
  ),
  {
    ...conventionalRoute(
      "conv-honam-west",
      "호남선(익산~고창)",
      "김제",
      ["iksan", "gimje", "buan", "gochang"],
      ["무궁화", "ITX"],
      [
        "iksan",
        "jeongeup",
        "gimje",
        "via-gimje-buan-rail",
        "buan",
        "via-buan-gochang-rail",
        "gochang",
      ],
    ),
    densify: false,
  },
  conventionalRoute(
    "conv-chungnam-loop",
    "충남내륙",
    "충남",
    ["cheonan", "onyang-oncheon", "asan", "hwanggan-gyeongbu", "nonsan"],
    ["무궁화"],
  ),
];