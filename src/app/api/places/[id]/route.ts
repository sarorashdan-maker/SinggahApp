import { NextRequest, NextResponse } from "next/server";
import { getDataSource, resolveRequestContext } from "@/lib/data";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const ds = getDataSource();
  const { userId, now } = await resolveRequestContext(request);
  const detail = await ds.getPlaceDetail({ placeId: id, userId, now });
  if (!detail) {
    return NextResponse.json({ error: "Place not found" }, { status: 404 });
  }
  return NextResponse.json(detail);
}
