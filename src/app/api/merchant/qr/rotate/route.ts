import { NextRequest, NextResponse } from "next/server";
import { getDataSource, resolveRequestContext } from "@/lib/data";

export async function POST(request: NextRequest) {
  const ds = getDataSource();
  const { userId } = await resolveRequestContext(request);
  const ctx = await ds.getMerchantForUser(userId);
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  try {
    const body = (await request.json()) as { placeId?: string };
    const placeId = body.placeId || ctx.places[0]?.id;
    if (!placeId) return NextResponse.json({ error: "Place not found" }, { status: 404 });
    const res = await ds.rotatePlaceQr({
      actorUserId: userId,
      merchantId: ctx.merchant.id,
      placeId,
    });
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: res.status });
    return NextResponse.json({ code: res.code });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
