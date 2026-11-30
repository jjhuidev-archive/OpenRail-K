import { conventionalRoute } from "./helpers";

export const phase4Routes = [
  conventionalRoute(
    "conv-tongyeong",
    "통영선",
    "통영",
    ["jinju", "suncheon", "yeocheon", "tongyeong"],
    ["무궁화"],
  ),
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
  conventionalRoute(
    "conv-namwon",
    "전북남부",
    "남원",
    ["jeonju", "namwon", "goksung", "hamyang", "geochang"],
    ["무궁화"],
  ),
  conventionalRoute(
    "conv-gyeongnam-daegu",
    "대구남부",
    "대구남",
    ["dongdaegu", "geochang", "hadong-sangju", "sangju"],
    ["무궁화"],
  ),
];