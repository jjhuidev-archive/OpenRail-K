export type StationKind = "terminal" | "major" | "stop";
export type RailOperator = "korail" | "sr";
export type RailServiceTier = "high-speed" | "conventional";

/** 코레일 노선도 점선 구간(공사·준비) */
export type RailRouteStatus = "operational" | "under-construction";

/** 역 — WGS84 지리 좌표 기준 */
export type MapNode = {
  id: string;
  name: string;
  geo: { lat: number; lng: number };
  kind: StationKind;
  /** MapLibre 심볼 라벨 오프셋 (px) */
  labelOffset?: { dx: number; dy: number };
};

/** 역 id 순서로 연결된 노선 */
export type RailRoute = {
  id: string;
  name: string;
  shortName: string;
  color: string;
  operator: RailOperator;
  /** 고속철(KTX·SRT) vs 일반·급행 간선 */
  serviceTier: RailServiceTier;
  trainTypes: string[];
  /** 정차 역 (지도 마커·선택) */
  nodeIds: string[];
  /** 노선 형상용 id (역 + via). 없으면 nodeIds */
  pathIds?: string[];
  /** OSM·스크립트로 갱신 시 전체 좌표 덮어쓰기 */
  pathLngLats?: [number, number][];
  /** 코레일 노선도(2026) 복선·단선·고속 구분 */
  trackClass?: "high-speed" | "double" | "single";
  routeStatus?: RailRouteStatus;
  /** OSM 역 자동 보강 생략 (구간 이탈 역 방지) */
  densify?: boolean;
};

export type RailNetwork = {
  nodes: MapNode[];
  routes: RailRoute[];
};

export type Station = MapNode;

export type RailLine = {
  id: string;
  name: string;
  shortName: string;
  color: string;
  serviceTier: RailServiceTier;
  trainTypes: string[];
  stations: Station[];
};