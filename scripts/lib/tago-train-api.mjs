/**
 * 국토부 TAGO 열차정보 (data.go.kr 15098552)
 * Base: https://apis.data.go.kr/1613000/TrainInfo (PascalCase operation)
 */

const DEFAULT_BASE = "https://apis.data.go.kr/1613000/TrainInfo";

/** 포털 Encoding(%2B…) 키는 searchParams 재인코딩 시 깨짐 → 쿼리에 그대로 붙임 */
function isPortalEncodingServiceKey(serviceKey) {
  return /%[0-9A-Fa-f]{2}/.test(serviceKey);
}

function buildUrl(base, operation, serviceKey, params) {
  const path = `${base.replace(/\/$/, "")}/${operation}`;
  const rest = new URLSearchParams();
  rest.set("_type", "json");
  for (const [k, v] of Object.entries(params ?? {})) {
    if (v === undefined || v === null || v === "") continue;
    rest.set(k, String(v));
  }
  if (isPortalEncodingServiceKey(serviceKey)) {
    return `${path}?serviceKey=${serviceKey}&${rest.toString()}`;
  }
  const url = new URL(path);
  url.searchParams.set("serviceKey", serviceKey);
  for (const [k, v] of rest) {
    url.searchParams.set(k, v);
  }
  return url.toString();
}

export async function tagoTrainGet(base, operation, serviceKey, params = {}) {
  const url = buildUrl(base, operation, serviceKey, params);
  const res = await fetch(url);
  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    throw new Error(`TAGO non-JSON (${res.status}): ${text.slice(0, 200)}`);
  }
  const gw = body?.OpenAPI_ServiceResponse?.cmmMsgHeader;
  if (gw?.returnReasonCode === "12" || gw?.errMsg) {
    const tag = gw.errMsg ?? gw.returnAuthMsg ?? "unknown";
    if (tag === "APPLICATION_ERROR" || gw.returnReasonCode === "01") {
      throw new Error(
        `TAGO ${operation} GW: APPLICATION_ERROR — 활용신청·Encoding/Decoding 인증키·.env.local DATA_GO_KR_SERVICE_KEY 확인 후 npm run test:tago-train`,
      );
    }
    throw new Error(`TAGO ${operation} GW: ${tag}`);
  }
  const header = body?.response?.header;
  const code = header?.resultCode;
  const msg = header?.resultMsg;
  if (code && code !== "00") {
    throw new Error(`TAGO ${operation} ${code}: ${msg}`);
  }
  return body?.response?.body;
}

export function tagoBaseUrl() {
  return (process.env.TAGO_TRAIN_BASE_URL ?? DEFAULT_BASE).replace(/\/$/, "");
}

/** 단일 item 또는 배열 정규화 */
export function tagoItems(body) {
  const items = body?.items?.item;
  if (items == null) return [];
  return Array.isArray(items) ? items : [items];
}