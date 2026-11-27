import { NextRequest, NextResponse } from "next/server";
import { getDataSource, resolveRequestContext } from "@/lib/data";

export async function POST(request: NextRequest) {
  const ds = getDataSource();
  const { userId } = await resolveRequestContext(request);
  await ds.deleteAccount(userId);
  return NextResponse.json({ deleted: true });
}
