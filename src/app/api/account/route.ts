import { NextRequest, NextResponse } from "next/server";
import { getDataSource, resolveRequestContext } from "@/lib/data";
import { Locale } from "@/types/quest";

export async function GET(request: NextRequest) {
  const ds = getDataSource();
  const { userId } = await resolveRequestContext(request);
  const profile = await ds.getProfile(userId);
  return NextResponse.json({ profile, mode: ds.mode });
}

export async function PATCH(request: NextRequest) {
  const ds = getDataSource();
  const { userId } = await resolveRequestContext(request);
  try {
    const body = (await request.json()) as {
      display_name?: string;
      locale?: Locale;
      visitor_type?: "local" | "visitor" | null;
    };
    const profile = await ds.updateProfile(userId, body);
    return NextResponse.json({ profile });
  } catch {
    return NextResponse.json({ error: "Update failed" }, { status: 400 });
  }
}

export async function POST(request: NextRequest) {
  const ds = getDataSource();
  const { userId } = await resolveRequestContext(request);
  try {
    const body = (await request.json()) as {
      email?: string;
      visitor_type?: "local" | "visitor";
    };
    if (!body.email || !body.email.includes("@")) {
      return NextResponse.json({ error: "Valid email required" }, { status: 400 });
    }
    const profile = await ds.linkAccount(userId, body.email, body.visitor_type);
    return NextResponse.json({ profile });
  } catch {
    return NextResponse.json({ error: "Link failed" }, { status: 400 });
  }
}
