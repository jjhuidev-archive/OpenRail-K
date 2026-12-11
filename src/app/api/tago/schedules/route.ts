import { NextResponse } from "next/server";
import { fetchTagoSchedules, formatTagoTime } from "@/lib/tago/server";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const depPlaceId = searchParams.get("depPlaceId");
  const arrPlaceId = searchParams.get("arrPlaceId");
  const depPlandTime =
    searchParams.get("date") ??
    new Date()
      .toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" })
      .replace(/-/g, "");

  if (!depPlaceId || !arrPlaceId) {
    return NextResponse.json(
      { error: "depPlaceId and arrPlaceId required" },
      { status: 400 },
    );
  }

  try {
    const raw = await fetchTagoSchedules(depPlaceId, arrPlaceId, depPlandTime);
    const trains = raw.map((t) => ({
      grade: t.traingradename ?? "",
      trainNo: t.trainno ?? "",
      depPlace: t.depplacename ?? "",
      arrPlace: t.arrplacename ?? "",
      depTime: formatTagoTime(t.depplandtime),
      arrTime: formatTagoTime(t.arrplandtime),
      depPlandTime: t.depplandtime,
      arrPlandTime: t.arrplandtime,
      adultCharge: t.adultcharge,
    }));
    return NextResponse.json({ date: depPlandTime, trains });
  } catch (e) {
    const message = e instanceof Error ? e.message : "TAGO error";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}