/**
 * 국토부 TAGO 열차정보 (data.go.kr 15098552)
 * Base: https://apis.data.go.kr/1613000/TrainInfo (PascalCase operation)
 */

const DEFAULT_BASE = "https://apis.data.go.kr/1613000/TrainInfo";

function buildUrl(base, operation, serviceKey, params) {
  const url = new URL(`${base.replace(/\/$/, "")}/${operation}`);
  url.searchParams.set("serviceKey", serviceKey);
  url.searchParams.set("_type", "json");
  for (const [k, v] of Object.entries(params ?? {})) {
    if (v === undefined || v === null || v === "") continue;
    url.searchParams.set(k, String(v));
  }
  return url;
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
    throw new Error(
      `TAGO ${operation} GW: ${gw.errMsg ?? gw.returnAuthMsg ?? "unknown"}`,
    );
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