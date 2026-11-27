import { NextRequest, NextResponse } from "next/server";
import { getDataSource, resolveRequestContext } from "@/lib/data";

export async function GET(request: NextRequest) {
  const ds = getDataSource();
  const { userId, now } = await resolveRequestContext(request);
  const ctx = await ds.getMerchantForUser(userId);
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const token = await ds.getCounterToken(ctx.merchant.id, now);
  return NextResponse.json(token);
}
