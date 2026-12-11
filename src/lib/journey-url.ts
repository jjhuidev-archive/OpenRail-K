/** URL 쿼리: 출발·도착 TAGO nodeId + 출발일 */

export const JOURNEY_PARAM_FROM = "from";
export const JOURNEY_PARAM_TO = "to";
export const JOURNEY_PARAM_DATE = "date";

export function readJourneyFromSearchParams(params: URLSearchParams): {
  depNodeId: string | null;
  arrNodeId: string | null;
  date: string | null;
} {
  return {
    depNodeId: params.get(JOURNEY_PARAM_FROM),
    arrNodeId: params.get(JOURNEY_PARAM_TO),
    date: params.get(JOURNEY_PARAM_DATE),
  };
}

export function writeJourneyToSearchParams(
  base: URLSearchParams,
  journey: {
    depNodeId: string;
    arrNodeId: string;
    date: string;
  },
): URLSearchParams {
  const next = new URLSearchParams(base.toString());
  next.set(JOURNEY_PARAM_FROM, journey.depNodeId);
  next.set(JOURNEY_PARAM_TO, journey.arrNodeId);
  next.set(JOURNEY_PARAM_DATE, journey.date);
  return next;
}

export function clearJourneyParams(base: URLSearchParams): URLSearchParams {
  const next = new URLSearchParams(base.toString());
  next.delete(JOURNEY_PARAM_FROM);
  next.delete(JOURNEY_PARAM_TO);
  next.delete(JOURNEY_PARAM_DATE);
  return next;
}

/** 노선 포커스는 URL에 남기지 않음 — 새로고침·북마크 링크도 초기 지도 */
export const ROUTE_PARAM = "route";

export function clearRouteParam(base: URLSearchParams): URLSearchParams {
  const next = new URLSearchParams(base.toString());
  next.delete(ROUTE_PARAM);
  return next;
}

/** 세션 상태로만 쓰는 쿼리(여정·노선) 일괄 제거 */
export function clearEphemeralMapParams(
  base: URLSearchParams,
): URLSearchParams {
  return clearRouteParam(clearJourneyParams(base));
}