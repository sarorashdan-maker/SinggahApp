import { NextRequest, NextResponse } from "next/server";
import { getDataSource, resolveRequestContext } from "@/lib/data";
import { RedeemMethod } from "@/types/quest";

export async function POST(request: NextRequest) {
  const ds = getDataSource();
  const { userId, now } = await resolveRequestContext(request);

  try {
    const body = (await request.json()) as {
      code?: string;
      method?: RedeemMethod;
      token?: string;
      pin?: string;
    };

    if (!body.code || (body.method !== "staff_qr" && body.method !== "staff_pin")) {
      return NextResponse.json(
        { status: "not_found", error: "code and valid method are required" },
        { status: 400 }
      );
    }

    const result = await ds.redeemVoucher({
      userId,
      code: body.code,
      method: body.method,
      token: body.token,
      pin: body.pin,
      now,
    });

    const httpStatus =
      result.status === "redeemed"
        ? 200
        : result.status === "account_required"
        ? 403
        : result.status === "already_used" || result.status === "cap_reached"
        ? 409
        : result.status === "voucher_locked" || result.status === "pin_locked"
        ? 429
        : 400;

    return NextResponse.json(result, { status: httpStatus });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
