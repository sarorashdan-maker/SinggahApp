import { NextRequest, NextResponse } from "next/server";
import { getDataSource, resolveRequestContext } from "@/lib/data";

export async function POST(request: NextRequest) {
  const ds = getDataSource();
  const { userId, now } = await resolveRequestContext(request);

  try {
    const body = (await request.json()) as {
      placeId?: string;
      lat?: number;
      lng?: number;
      accuracy?: number;
    };

    if (!body.placeId || typeof body.lat !== "number" || typeof body.lng !== "number") {
      return NextResponse.json(
        { status: "location_required", error: "placeId, lat, and lng are required" },
        { status: 400 }
      );
    }

    const result = await ds.checkinByGps({
      userId,
      placeId: body.placeId,
      lat: body.lat,
      lng: body.lng,
      accuracy: typeof body.accuracy === "number" ? body.accuracy : 15,
      now,
    });

    const httpStatus =
      result.status === "unlocked"
        ? 200
        : result.status === "rate_limited"
        ? 429
        : result.status === "place_not_found"
        ? 404
        : 400;

    return NextResponse.json(result, { status: httpStatus });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
