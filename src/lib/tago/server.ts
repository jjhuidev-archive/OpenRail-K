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

async function tagoGet(
  operation: string,
  params: Record<string, string | number | undefined> = {},
): Promise<unknown> {
  const url = new URL(`${baseUrl()}/${operation}`);
  url.searchParams.set("serviceKey", serviceKey());
  url.searchParams.set("_type", "json");
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === "") continue;
    url.searchParams.set(k, String(v));
  }
  const res = await fetch(url, { next: { revalidate: 300 } });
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
  const gw = body.OpenAPI_ServiceResponse?.cmmMsgHeader;
  if (gw?.errMsg) throw new Error(gw.errMsg);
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

export function formatTagoTime(raw?: string): string {
  if (!raw || raw.length < 12) return raw ?? "";
  const h = raw.slice(8, 10);
  const m = raw.slice(10, 12);
  return `${h}:${m}`;
}