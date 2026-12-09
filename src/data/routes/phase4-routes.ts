import { conventionalRoute } from "./helpers";

export const phase4Routes = [
  conventionalRoute(
    "conv-gwangyang",
    "광양선",
    "광양",
    ["gwangju", "guryegu", "goksung", "gwangyang"],
    ["무궁화"],
    ["gwangju", "naju", "jeonju", "guryegu", "goksung", "gwangyang"],
  ),
  conventionalRoute(
    "conv-hadong",
    "하동선",
    "하동",
    ["masan", "jinju", "hadong"],
    ["무궁화"],
  ),
  {
    ...conventionalRoute(
      "conv-honam-branch",
      "경전선(순천~보성송정)",
      "보성",
      ["suncheon", "beolgyo", "boseong-songjeong", "goheung"],
      ["무궁화"],
      [
        "suncheon",
        "beolgyo",
        "boseong",
        "boseong-songjeong",
        "via-boseong-goheung-rail",
        "goheung",
      ],
    ),
    densify: false,
  },
  {
    ...conventionalRoute(
      "conv-namwon",
      "전라선(전주~곡성)",
      "남원",
      ["jeonju", "imsil", "osu-jeonnam", "namwon", "goksung"],
      ["무궁화", "ITX"],
    ),
    densify: false,
  },
];