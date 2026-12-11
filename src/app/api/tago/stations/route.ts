import { NextResponse } from "next/server";
import { searchTagoStations } from "@/lib/tago/stations-data";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") ?? "";
  const limit = Math.min(Number(searchParams.get("limit") ?? 20), 50);
  const rows = searchTagoStations(q, limit);
  return NextResponse.json({ stations: rows });
}