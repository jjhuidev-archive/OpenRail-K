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
};