import { NextRequest, NextResponse } from "next/server";
import { getDataSource, resolveRequestContext } from "@/lib/data";

export async function POST(request: NextRequest) {
  const ds = getDataSource();
  const { userId, now } = await resolveRequestContext(request);

  try {
    const body = (await request.json()) as {
      code?: string;
      lat?: number | null;
      lng?: number | null;
      accuracy?: number | null;
    };

    if (!body.code || !body.code.trim()) {
      return NextResponse.json({ status: "invalid_qr" }, { status: 400 });
    }

    const result = await ds.checkinByQr({
      userId,
      code: body.code.trim(),
      lat: body.lat ?? null,
      lng: body.lng ?? null,
      accuracy: body.accuracy ?? null,
      now,
    });

    const httpStatus =
      result.status === "unlocked"
        ? 200
        : result.status === "already_checked_in_today"
        ? 200
        : result.status === "rate_limited"
        ? 429
        : 400;

    return NextResponse.json(result, { status: httpStatus });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
