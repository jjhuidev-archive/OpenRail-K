/**
 * TAGO 열차 API (서버 전용 — DATA_GO_KR_SERVICE_KEY)
 */

const DEFAULT_BASE = "https://apis.data.go.kr/1613000/TrainInfo";

function serviceKey(): string {
  const key = process.env.DATA_GO_KR_SERVICE_KEY?.trim();
  if (!key) {
    throw new Error("DATA_GO_KR_SERVICE_KEY not configured");
  }
  return key;
}

function baseUrl(): string {
  return (process.env.TAGO_TRAIN_BASE_URL ?? DEFAULT_BASE).replace(/\/$/, "");
}

export type TagoTrainRow = {
  traingradename?: string;
  trainno?: string;
  depplacename?: string;
  arrplacename?: string;
  depplandtime?: string;
  arrplandtime?: string;
  adultcharge?: string;
};

function buildTagoRequestUrl(
  operation: string,
  params: Record<string, string | number | undefined>,
): string {
  const path = `${baseUrl()}/${operation}`;
  const key = serviceKey();
  const rest = new URLSearchParams();
  rest.set("_type", "json");
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === "") continue;
    rest.set(k, String(v));
  }
  // 포털 Encoding 키(%2B…): URLSearchParams 가 % 를 이중 인코딩함
  if (/%[0-9A-Fa-f]{2}/.test(key)) {
    return `${path}?serviceKey=${key}&${rest.toString()}`;
  }
  const url = new URL(path);
  url.searchParams.set("serviceKey", key);
  for (const [k, v] of rest) {
    url.searchParams.set(k, v);
  }
  return url.toString();
}

async function tagoGet(
  operation: string,
  params: Record<string, string | number | undefined> = {},
): Promise<unknown> {
  const res = await fetch(buildTagoRequestUrl(operation, params), {
    next: { revalidate: 300 },
  });
  const text = await res.text();
  let body: {
    response?: { header?: { resultCode?: string; resultMsg?: string }; body?: unknown };
    OpenAPI_ServiceResponse?: { cmmMsgHeader?: { errMsg?: string } };
  };
  try {
    body = JSON.parse(text) as typeof body;
  } catch {
    throw new Error(`TAGO invalid JSON (${res.status})`);
  }
  const gw = body.OpenAPI_ServiceResponse?.cmmMsgHeader as
    | {
        errMsg?: string;
        returnAuthMsg?: string;
        returnReasonCode?: string;
      }
    | undefined;
  if (gw?.errMsg) {
    throw new Error(formatDataGoKrGatewayError(gw));
  }
  const header = body.response?.header;
  if (header?.resultCode && header.resultCode !== "00") {
    throw new Error(header.resultMsg ?? `TAGO ${header.resultCode}`);
  }
  return body.response?.body;
}

function items(body: unknown): Record<string, string>[] {
  const itemsWrap = (body as { items?: { item?: unknown } })?.items?.item;
  if (itemsWrap == null) return [];
  return Array.isArray(itemsWrap) ? itemsWrap : [itemsWrap as Record<string, string>];
}

export async function fetchTagoSchedules(
  depPlaceId: string,
  arrPlaceId: string,
  depPlandTime: string,
  numOfRows = 50,
): Promise<TagoTrainRow[]> {
  const body = await tagoGet("GetStrtpntAlocFndTrainInfo", {
    depPlaceId,
    arrPlaceId,
    depPlandTime,
    numOfRows,
  });
  return items(body) as TagoTrainRow[];
}

function formatDataGoKrGatewayError(gw: {
  errMsg?: string;
  returnAuthMsg?: string;
  returnReasonCode?: string;
}): string {
  const code = gw.returnReasonCode;
  const tag = gw.errMsg ?? gw.returnAuthMsg ?? "공공데이터 오류";
  if (tag === "APPLICATION_ERROR" || code === "01") {
    return [
      "공공데이터 GW 오류(APPLICATION_ERROR).",
      "마이페이지에서 [국토부 TAGO 열차정보] 활용신청·일반 인증키(Encoding 또는 Decoding 중 포털에서 제공된 키)를 확인하고,",
      ".env.local 의 DATA_GO_KR_SERVICE_KEY 를 갱신한 뒤 `npm run test:tago-train` 으로 검증하세요.",
      "동일하면 잠시 후 재시도하거나 활용지원센터(1566-0025)에 문의하세요.",
    ].join(" ");
  }
  if (code === "30" || tag.includes("NOT_REGISTERED")) {
    return "등록되지 않은 인증키입니다. TAGO 열차정보 활용신청 후 Decoding 키를 .env.local 에 넣으세요.";
  }
  if (code === "20" || tag.includes("ACCESS_DENIED") || tag.includes("PERMISSION")) {
    return "TAGO 열차정보 API 활용신청이 승인되지 않았습니다. 공공데이터포털에서 활용신청 상태를 확인하세요.";
  }
  return gw.returnAuthMsg ?? tag;
}

export function formatTagoTime(raw?: string): string {
  if (!raw || raw.length < 12) return raw ?? "";
  const h = raw.slice(8, 10);
  const m = raw.slice(10, 12);
  return `${h}:${m}`;
}