import type { MapNode } from "@/types/rail";

/** 정차역이 아닌 노선 형상용 경유점 (WGS84) */
export const viaCatalog: Record<string, Omit<MapNode, "kind"> & { kind: "via" }> = {
  "via-pyeongtaek-bypass": {
    id: "via-pyeongtaek-bypass",
    name: "평택 우회",
    geo: { lat: 36.912, lng: 127.062 },
    kind: "via",
  },
  "via-chungju-corridor": {
    id: "via-chungju-corridor",
    name: "충주",
    geo: { lat: 36.981, lng: 127.929 },
    kind: "via",
  },
  "via-daegu-east": {
    id: "via-daegu-east",
    name: "대구 동측",
    geo: { lat: 35.92, lng: 128.72 },
    kind: "via",
  },
  "via-seohae-hongseong": {
    id: "via-seohae-hongseong",
    name: "서해 연안",
    geo: { lat: 36.66, lng: 126.7 },
    kind: "via",
  },
  "via-donghae-busan-coast": {
    id: "via-donghae-busan-coast",
    name: "해운대 연안",
    geo: { lat: 35.21, lng: 129.28 },
    kind: "via",
  },
  "via-coast-pohang": {
    id: "via-coast-pohang",
    name: "동해안",
    geo: { lat: 36.22, lng: 129.12 },
    kind: "via",
  },
  "via-honam-plateau": {
    id: "via-honam-plateau",
    name: "호남 고원",
    geo: { lat: 35.55, lng: 127.05 },
    kind: "via",
  },
  "via-gangneung-jejin": {
    id: "via-gangneung-jejin",
    name: "고성 해안",
    geo: { lat: 38.05, lng: 128.62 },
    kind: "via",
  },
  "via-chuncheon-sokcho": {
    id: "via-chuncheon-sokcho",
    name: "강원 동해",
    geo: { lat: 38.1, lng: 128.45 },
    kind: "via",
  },
};