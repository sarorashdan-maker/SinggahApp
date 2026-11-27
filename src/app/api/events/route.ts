import { NextRequest, NextResponse } from "next/server";
import { getDataSource, resolveRequestContext } from "@/lib/data";
import { AnalyticsEventName } from "@/types/quest";

const ALLOWED: Set<string> = new Set([
  "app_open",
  "quest_start",
  "stop_unlocked",
  "quest_complete",
  "voucher_issued",
  "voucher_redeemed",
  "review_submitted",
  "account_linked",
  "gps_denied",
  "camera_denied",
]);

export async function POST(request: NextRequest) {
  const ds = getDataSource();
  const { userId } = await resolveRequestContext(request);
  try {
    const body = (await request.json()) as {
      name?: string;
      props?: Record<string, unknown>;
    };
    if (!body.name || !ALLOWED.has(body.name)) {
      return NextResponse.json({ error: "Unknown event" }, { status: 400 });
    }
    await ds.trackEvent({
      userId,
      name: body.name as AnalyticsEventName,
      props: body.props || {},
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
}
