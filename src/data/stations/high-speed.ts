import type { MapNode } from "@/types/rail";
import { st } from "./helpers";

/** KTX·SRT 고속역 (기준) */
export const highSpeedStations: MapNode[] = [
  st("seoul", "서울", 37.554726, 126.970694, "terminal"),
  st("suseo", "수서", 37.483722, 127.102583, "terminal"),
  st("yongsan", "용산", 37.529849, 126.964561, "major"),
  st("dongtan", "동탄", 37.200055, 127.105347, "major"),
  st("gwangmyeong", "광명", 37.416255, 126.884466, "major"),
  st("pyeongtaek-jije", "평택지제", 36.991667, 127.081944, "major"),
  st("cheonan-asan", "천안아산", 36.794595, 127.104812, "stop"),
  st("osong", "오송", 36.619692, 127.214755, "major"),
  st("daejeon", "대전", 36.33205, 127.434731, "major"),
  st("iksan", "익산", 35.940185, 126.946489, "major"),
  st("jeonju", "전주", 35.838889, 127.136389, "major"),
  st("gimcheon-gumi", "김천구미", 36.127953, 128.116741, "stop"),
  st("dongdaegu", "동대구", 35.879527, 128.628327, "major"),
  st("pohang", "포항", 36.071233, 129.342678, "major"),
  st("singyeongju", "신경주", 35.812455, 129.138506, "stop"),
  st("ulsan", "울산(통도사)", 35.550935, 129.138506, "stop"),
  st("busan", "부산", 35.11509, 129.041412, "terminal"),
  st("masan", "창원중앙", 35.220033, 128.681608, "major"),
  st("jinju", "진주", 35.168344, 128.063345, "stop"),
  st("gwangju", "광주송정", 35.137922, 126.790586, "major"),
  st("naju", "나주", 35.025969, 126.712883, "stop"),
  st("mokpo", "목포", 34.793689, 126.380989, "terminal"),
  st("gangneung", "강릉", 37.764458, 128.897759, "terminal"),
  st("suncheon", "순천", 34.945526, 127.543196, "major"),
  st("yeosu", "여수EXPO", 34.752941, 127.652398, "terminal"),
];