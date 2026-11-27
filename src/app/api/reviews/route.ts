import { NextRequest, NextResponse } from "next/server";
import { getDataSource, resolveRequestContext } from "@/lib/data";

export async function POST(request: NextRequest) {
  const ds = getDataSource();
  const { userId } = await resolveRequestContext(request);
  try {
    const body = (await request.json()) as {
      placeId?: string;
      rating?: number;
      body?: string;
    };
    if (!body.placeId || typeof body.rating !== "number" || !body.body) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }
    const res = await ds.createReview({
      userId,
      placeId: body.placeId,
      rating: body.rating,
      body: body.body,
    });
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: res.status });
    }
    return NextResponse.json({ review: res.review }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  const ds = getDataSource();
  const { userId } = await resolveRequestContext(request);
  try {
    const body = (await request.json()) as { reviewId?: string };
    if (!body.reviewId) {
      return NextResponse.json({ error: "reviewId required" }, { status: 400 });
    }
    const res = await ds.toggleReviewVote({ userId, reviewId: body.reviewId });
    return NextResponse.json(res);
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
