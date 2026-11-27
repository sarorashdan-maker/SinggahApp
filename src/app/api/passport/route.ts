import { NextRequest, NextResponse } from "next/server";
import { getDataSource, resolveRequestContext } from "@/lib/data";

export async function GET(request: NextRequest) {
  const ds = getDataSource();
  const { userId, now } = await resolveRequestContext(request);
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const detail = await ds.getVoucherDetail(code, userId, now);
    if (!detail) {
      return NextResponse.json({ error: "Voucher not found" }, { status: 404 });
    }
    const profile = await ds.getProfile(userId);
    return NextResponse.json({ ...detail, profile });
  }

  const passport = await ds.getPassport(userId, now);
  return NextResponse.json(passport);
}
