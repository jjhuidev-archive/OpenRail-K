import { conventionalRoute } from "./helpers";

export const phase4Routes = [
  conventionalRoute(
    "conv-gwangyang",
    "광양선",
    "광양",
    ["gwangju", "gurye", "goksung", "gwangyang"],
    ["무궁화"],
  ),
  conventionalRoute(
    "conv-hadong",
    "하동선",
    "하동",
    ["masan", "jinju", "hadong"],
    ["무궁화"],
  ),
  conventionalRoute(
    "conv-honam-branch",
    "보성·고흥",
    "보성",
    ["suncheon", "gurye", "boseong-songjeong", "goheung"],
    ["무궁화"],
  ),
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