import { NextRequest, NextResponse } from "next/server";
import { getDataSource, resolveRequestContext } from "@/lib/data";
import { ReviewStatus } from "@/types/quest";

async function requireAdmin(request: NextRequest) {
  const ds = getDataSource();
  const { userId } = await resolveRequestContext(request);
  const profile = await ds.getProfile(userId);
  if (!profile?.is_admin) return null;
  return { ds, profile };
}

export async function GET(request: NextRequest) {
  const ctx = await requireAdmin(request);
  if (!ctx) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const [funnel, reviews, flags, entities] = await Promise.all([
    ctx.ds.getPilotFunnel(),
    ctx.ds.listAllReviewsForAdmin(),
    ctx.ds.listFraudFlags(),
    ctx.ds.adminListEntities(),
  ]);

  if (searchParams.get("export") === "csv") {
    const rows = [
      ["metric", "value", "day90_target"],
      ["quest_starts", String(funnel.quest_starts), "1000+"],
      ["quest_completion_rate_pct", `${funnel.quest_completion_rate_pct}%`, ">=30%"],
      ["verified_checkins", String(funnel.verified_checkins), "1500+"],
      ["reward_redemptions", String(funnel.reward_redemptions), "300+"],
      ["verified_reviews_published", String(funnel.verified_reviews_published), "200+"],
      ["players_3plus_venues_pct", `${funnel.players_3plus_venues_pct}%`, "report"],
      ["guest_to_linked_pct", `${funnel.guest_to_linked_pct}%`, "report"],
      ["merchants_willing_to_pay_pct", `${funnel.merchants_willing_to_pay_pct}%`, ">=50%"],
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="kuching-pilot-funnel.csv"',
      },
    });
  }

  return NextResponse.json({ funnel, reviews, flags, ...entities });
}

export async function POST(request: NextRequest) {
  const ctx = await requireAdmin(request);
  if (!ctx) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await request.json();
    switch (body.action) {
      case "moderate_review":
        await ctx.ds.moderateReview(body.reviewId, body.status as ReviewStatus);
        return NextResponse.json({ ok: true });
      case "resolve_flag":
        await ctx.ds.resolveFraudFlag({
          checkinId: body.checkinId,
          action: body.resolution,
        });
        return NextResponse.json({ ok: true });
      case "set_willing_pct": {
        const pct = await ctx.ds.setMerchantsWillingPct(Number(body.pct));
        return NextResponse.json({ merchants_willing_to_pay_pct: pct });
      }
      case "create_place": {
        const place = await ctx.ds.adminCreatePlace(body.payload);
        return NextResponse.json({ place }, { status: 201 });
      }
      case "create_collectible": {
        const collectible = await ctx.ds.adminCreateCollectible(body.payload);
        return NextResponse.json({ collectible }, { status: 201 });
      }
      case "create_quest": {
        const quest = await ctx.ds.adminCreateQuest(body.payload);
        return NextResponse.json({ quest }, { status: 201 });
      }
      case "create_merchant": {
        const merchant = await ctx.ds.adminCreateMerchant(body.payload);
        return NextResponse.json({ merchant }, { status: 201 });
      }
      default:
        return NextResponse.json({ error: "Unknown admin action" }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
