import { conventionalRoute } from "./helpers";

export const phase5Routes = [
  conventionalRoute(
    "conv-chungbuk",
    "충북선",
    "충북",
    ["jochiwon", "ogwon", "cheongju", "chungju", "jecheon"],
    ["무궁화", "ITX"],
  ),
  conventionalRoute(
    "conv-goesan",
    "괴산·영동",
    "괴산",
    ["jecheon", "goesan", "boeun", "yeongdong", "cheongju"],
    ["무궁화"],
  ),
  conventionalRoute(
    "conv-daegaya",
    "대구경불",
    "대구경",
    ["gimcheon-gumi", "gimcheon", "sangju", "mun-gyul", "uiseong", "dongdaegu"],
    ["무궁화"],
  ),
  conventionalRoute(
    "conv-gyeongsan",
    "경산선",
    "경산",
    ["dongdaegu", "gyeongsan", "gyeongju"],
    ["무궁화"],
  ),
  conventionalRoute(
    "conv-honam-west",
    "전북서해",
    "전북서",
    ["iksan", "gimje", "buan", "gochang"],
    ["무궁화"],
  ),
  conventionalRoute(
    "conv-chungnam-loop",
    "충남내륙",
    "충남",
    ["cheonan", "onyang-oncheon", "asan", "hwanggan", "nonsan"],
    ["무궁화"],
  ),
];