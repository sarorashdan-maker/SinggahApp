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
    const body = (await request.json()) as { pin?: string };
    const res = await ds.setMerchantPin({
      actorUserId: userId,
      merchantId: ctx.merchant.id,
      pin: body.pin || "",
    });
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: res.status });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
