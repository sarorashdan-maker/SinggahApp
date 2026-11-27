import { NextRequest, NextResponse } from "next/server";
import { getDataSource, resolveRequestContext } from "@/lib/data";
import { LureWindow, Offer } from "@/types/quest";

export async function GET(request: NextRequest) {
  const ds = getDataSource();
  const { userId, now } = await resolveRequestContext(request);
  const ctx = await ds.getMerchantForUser(userId);
  if (!ctx) {
    return NextResponse.json(
      { error: "This account isn't linked to a business. Contact ASAI." },
      { status: 403 }
    );
  }
  const [stats, config] = await Promise.all([
    ds.getMerchantStats(ctx.merchant.id, now),
    ds.getMerchantOffersAndLures(ctx.merchant.id),
  ]);

  // Also load published reviews for merchant's places
  const reviewsByPlace = await Promise.all(
    ctx.places.map((p) => ds.getPlaceDetail({ placeId: p.id, userId, now }))
  );
  const reviews = reviewsByPlace
    .flatMap((d) => (d ? d.reviews.filter((r) => r.status === "published") : []))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  return NextResponse.json({
    merchant: ctx.merchant,
    role: ctx.role,
    places: ctx.places,
    stats,
    ...config,
    reviews,
  });
}

export async function POST(request: NextRequest) {
  const ds = getDataSource();
  const { userId } = await resolveRequestContext(request);
  const ctx = await ds.getMerchantForUser(userId);
  if (!ctx) {
    return NextResponse.json({ error: "Not a merchant member" }, { status: 403 });
  }

  try {
    const body = (await request.json()) as {
      action: "upsert_offer" | "upsert_lure" | "delete_lure";
      placeId?: string;
      offer?: Partial<Offer> & { headline: string; offer_type: Offer["offer_type"] };
      lure?: Partial<LureWindow> & {
        label: string;
        days_of_week: number[];
        start_time: string;
        end_time: string;
        xp_multiplier: number;
      };
      lureId?: string;
    };

    const placeId = body.placeId || ctx.places[0]?.id;
    if (body.action === "upsert_offer" && body.offer && placeId) {
      const res = await ds.upsertOffer({
        actorUserId: userId,
        merchantId: ctx.merchant.id,
        placeId,
        offer: body.offer,
      });
      if (!res.ok) return NextResponse.json({ error: res.error }, { status: res.status });
      return NextResponse.json({ offer: res.offer });
    }

    if (body.action === "upsert_lure" && body.lure && placeId) {
      const res = await ds.upsertLure({
        actorUserId: userId,
        merchantId: ctx.merchant.id,
        placeId,
        lure: body.lure,
      });
      if (!res.ok) return NextResponse.json({ error: res.error }, { status: res.status });
      return NextResponse.json({ lure: res.lure });
    }

    if (body.action === "delete_lure" && body.lureId) {
      const res = await ds.deleteLure({
        actorUserId: userId,
        merchantId: ctx.merchant.id,
        lureId: body.lureId,
      });
      if (!res.ok) return NextResponse.json({ error: res.error }, { status: 403 });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
