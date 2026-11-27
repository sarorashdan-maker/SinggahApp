import { NextRequest, NextResponse } from "next/server";
import { getDataSource, resolveRequestContext } from "@/lib/data";

export async function GET(request: NextRequest) {
  const ds = getDataSource();
  const { userId, now } = await resolveRequestContext(request);
  const { searchParams } = new URL(request.url);
  const latStr = searchParams.get("lat");
  const lngStr = searchParams.get("lng");

  const coords =
    latStr && lngStr && !Number.isNaN(Number(latStr)) && !Number.isNaN(Number(lngStr))
      ? { lat: Number(latStr), lng: Number(lngStr) }
      : null;

  const [places, quests, profile] = await Promise.all([
    ds.getNearbyPlaces({ userId, coords, now }),
    ds.listQuests(false),
    ds.getProfile(userId),
  ]);

  return NextResponse.json({
    mode: ds.mode,
    serverTime: now.toISOString(),
    profile,
    quests,
    places,
  });
}
