import { NextResponse, type NextRequest } from "next/server";
import { cleanQuery, suggestApps } from "@/lib/data";

export async function GET(req: NextRequest) {
  const q = cleanQuery(req.nextUrl.searchParams.get("q"));
  if (q.length < 2) return NextResponse.json({ items: [] });
  try {
    return NextResponse.json({ items: await suggestApps(q) });
  } catch {
    return NextResponse.json({ items: [] }, { status: 500 });
  }
}
