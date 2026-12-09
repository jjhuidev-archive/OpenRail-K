import type { MapNode } from "@/types/rail";
import { highSpeedStations } from "./high-speed";
import { phase1GyeongbuStations } from "./phase1-gyeongbu";
import { phase2CapitalStations } from "./phase2-capital";
import { phase3HonamGangwonStations } from "./phase3-honam-gangwon";
import { phase4GyeongnamJeonnamStations } from "./phase4-gyeongnam-jeonnam";
import { phase5ChungcheongGyeongbukStations } from "./phase5-chungcheong-gyeongbuk";
import { phase7BranchStations } from "./phase7-branches";
import { phase8Map2026Stations } from "./phase8-map2026";
import { phase9StubStations } from "./phase9-stubs";
import { phase7OsmStations } from "./phase7-osm";
import { phase10OfficialHonamStations } from "./phase10-official-honam";

function mergeStations(lists: MapNode[][]): MapNode[] {
  const byId = new Map<string, MapNode>();
  for (const list of lists) {
    for (const node of list) {
      if (!byId.has(node.id)) byId.set(node.id, node);
    }
  }
  return [...byId.values()];
}

const coreStations = mergeStations([
  highSpeedStations,
  phase1GyeongbuStations,
  phase2CapitalStations,
  phase3HonamGangwonStations,
  phase4GyeongnamJeonnamStations,
  phase5ChungcheongGyeongbukStations,
  phase7BranchStations,
  phase8Map2026Stations,
  phase9StubStations,
  phase10OfficialHonamStations,
]);

export const allStations = [...coreStations, ...phase7OsmStations(coreStations)];