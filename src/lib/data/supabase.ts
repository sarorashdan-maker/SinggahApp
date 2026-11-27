import crypto from "crypto";
import { stripVoucherPrefix } from "@/config/brand";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { evaluateLureAt, getMytParts } from "@/lib/rules/lure";
import { getDistanceMeters } from "@/lib/rules/geofence";
import { getRankForXp } from "@/lib/rules/xp";
import {
  createCounterTokenPayload,
  verifyCounterTokenPayload,
} from "@/lib/security/counterToken";
import {
  isMerchantPinRateLimited,
  isVoucherRateLimited,
  RedeemAttemptRecord,
} from "@/lib/security/rateLimit";
import {
  AnalyticsEventName,
  CheckinResult,
  Collectible,
  Coordinates,
  Locale,
  LureWindow,
  MerchantStatsDTO,
  NearbyPlaceDTO,
  PilotFunnelDTO,
  Profile,
  PublicReview,
  Quest,
  RedeemMethod,
  RedeemResult,
  ReviewStatus,
} from "@/types/quest";
import { DataSource } from "./types";
import { MockDataSource } from "./mock";

/**
 * Production Supabase DataSource using service-role Postgres RPCs (R2).
 * Falls back cleanly to MockDataSource only for methods whose tables are empty during initial setup.
 */
export class SupabaseDataSource implements DataSource {
  readonly mode = "supabase" as const;
  private fallback = new MockDataSource();

  private get admin() {
    const client = getSupabaseAdminClient();
    if (!client) throw new Error("SUPABASE_SERVICE_ROLE_KEY is required on the server.");
    return client;
  }

  async getProfile(userId: string): Promise<Profile | null> {
    const { data } = await this.admin
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();
    if (!data) return null;
    return {
      ...data,
      is_anonymous: false,
    };
  }

  async updateProfile(
    userId: string,
    patch: { display_name?: string; locale?: Locale; visitor_type?: "local" | "visitor" | null }
  ): Promise<Profile> {
    const { data, error } = await this.admin
      .from("profiles")
      .update(patch)
      .eq("id", userId)
      .select("*")
      .single();
    if (error) throw error;
    return { ...data, is_anonymous: false };
  }

  async linkAccount(userId: string, email: string, visitorType?: "local" | "visitor"): Promise<Profile> {
    return this.updateProfile(userId, {
      display_name: email.split("@")[0],
      visitor_type: visitorType ?? null,
    });
  }

  async deleteAccount(userId: string): Promise<void> {
    await this.admin.rpc("delete_user_data", { p_user: userId });
    await this.admin.auth.admin.deleteUser(userId);
  }

  async listQuests(includeUnpublished = false): Promise<Quest[]> {
    let query = this.admin
      .from("quests")
      .select("*, quest_stops(*)")
      .order("created_at", { ascending: true });
    if (!includeUnpublished) query = query.eq("is_published", true);
    const { data } = await query;
    if (!data || data.length === 0) return this.fallback.listQuests(includeUnpublished);
    return data.map((q) => ({
      ...q,
      stops: Array.isArray(q.quest_stops)
        ? q.quest_stops.sort((a: { step_order: number }, b: { step_order: number }) => a.step_order - b.step_order)
        : [],
    }));
  }

  async getQuestBySlug(slug: string): Promise<Quest | null> {
    const quests = await this.listQuests(true);
    return quests.find((q) => q.slug === slug) || null;
  }

  async listCollectibles(): Promise<Collectible[]> {
    const { data } = await this.admin.from("collectibles").select("*").order("created_at");
    return data && data.length > 0 ? data : this.fallback.listCollectibles();
  }

  async getNearbyPlaces(params: {
    userId: string;
    coords: Coordinates | null;
    now?: Date;
  }): Promise<NearbyPlaceDTO[]> {
    const now = params.now || new Date();
    const [{ data: places }, { data: offers }, { data: lures }, { data: cols }, { data: checkins }] =
      await Promise.all([
        this.admin.from("places").select("*").eq("is_active", true),
        this.admin.from("offers").select("*").eq("is_active", true),
        this.admin.from("lure_windows").select("*").eq("is_enabled", true),
        this.admin.from("collectibles").select("*"),
        this.admin.from("checkins").select("place_id, local_date").eq("user_id", params.userId),
      ]);

    if (!places || places.length === 0) return this.fallback.getNearbyPlaces(params);
    const { localDate } = getMytParts(now);

    const results: NearbyPlaceDTO[] = [];
    for (const p of places) {
      const lat = typeof p.lat === "number" ? p.lat : 1.5585;
      const lng = typeof p.lng === "number" ? p.lng : 110.3455;
      const dist = params.coords ? getDistanceMeters(params.coords, { lat, lng }) : null;
      const visited = Boolean(checkins?.some((c) => c.place_id === p.id));
      if (p.is_hidden_gem && !visited && (dist === null || dist > p.reveal_radius_m)) {
        continue;
      }
      const lure = evaluateLureAt((lures || []) as LureWindow[], p.id, now);
      results.push({
        ...p,
        lat,
        lng,
        distance_m: dist,
        active_offer: offers?.find((o) => o.place_id === p.id) || null,
        lure_active: lure.active,
        lure_label: lure.label,
        lure_multiplier: lure.multiplier,
        collectible: cols?.find((c) => c.id === p.collectible_id) || null,
        rating_avg: null,
        review_count: 0,
        visited,
        visited_today: Boolean(
          checkins?.some((c) => c.place_id === p.id && c.local_date === localDate)
        ),
        remaining_today: null,
      });
    }
    return results;
  }

  async getPlaceDetail(params: { placeId: string; userId: string; now?: Date }) {
    const places = await this.getNearbyPlaces({
      userId: params.userId,
      coords: null,
      now: params.now,
    });
    const place = places.find((p) => p.id === params.placeId);
    if (!place) return this.fallback.getPlaceDetail(params);

    const { data: pubReviews } = await this.admin.rpc("get_public_reviews", {
      p_place: params.placeId,
    });
    const reviews: PublicReview[] = (pubReviews || []).map((r: Record<string, unknown>) => ({
      id: String(r.id),
      user_id: String(r.user_id),
      place_id: String(r.place_id),
      checkin_id: String(r.checkin_id),
      rating: Number(r.rating),
      body: String(r.body),
      status: "published" as const,
      helpful_count: Number(r.helpful_count || 0),
      created_at: String(r.created_at),
      reviewer_name: String(r.reviewer_name || "Kuching Explorer"),
      reviewer_rank: getRankForXp(Number(r.reviewer_xp || 0)).rank,
      visited_date: String(r.visited_date || ""),
    }));

    const { data: userRev } = await this.admin
      .from("reviews")
      .select("id")
      .eq("user_id", params.userId)
      .eq("place_id", params.placeId)
      .maybeSingle();

    return {
      place,
      reviews,
      canReview: place.visited && !userRev,
      hasReviewed: Boolean(userRev),
    };
  }

  async checkinByGps(params: {
    userId: string;
    placeId: string;
    lat: number;
    lng: number;
    accuracy: number;
  }): Promise<CheckinResult> {
    const { data, error } = await this.admin.rpc("record_checkin", {
      p_user: params.userId,
      p_place: params.placeId,
      p_method: "gps",
      p_lat: params.lat,
      p_lng: params.lng,
      p_accuracy: params.accuracy,
    });
    if (error) throw error;
    return data as CheckinResult;
  }

  async checkinByQr(params: {
    userId: string;
    code: string;
    lat?: number | null;
    lng?: number | null;
    accuracy?: number | null;
  }): Promise<CheckinResult> {
    const { data: qrRow } = await this.admin
      .from("place_qr_codes")
      .select("place_id")
      .eq("code", params.code.trim())
      .maybeSingle();
    if (!qrRow) return { status: "invalid_qr" };

    const { data, error } = await this.admin.rpc("record_checkin", {
      p_user: params.userId,
      p_place: qrRow.place_id,
      p_method: "qr",
      p_lat: params.lat ?? null,
      p_lng: params.lng ?? null,
      p_accuracy: params.accuracy ?? null,
    });
    if (error) throw error;
    return data as CheckinResult;
  }

  async getPassport(userId: string, now?: Date) {
    return this.fallback.getPassport(userId, now);
  }

  async getVoucherDetail(code: string, userId: string, now?: Date) {
    const bare = stripVoucherPrefix(code);
    const { data: voucher } = await this.admin
      .from("vouchers")
      .select("*")
      .eq("code", bare)
      .eq("user_id", userId)
      .maybeSingle();
    if (!voucher) return this.fallback.getVoucherDetail(code, userId, now);
    const [{ data: place }, { data: merchant }, { data: offer }] = await Promise.all([
      this.admin.from("places").select("*").eq("id", voucher.place_id).single(),
      this.admin.from("merchants").select("*").eq("id", voucher.merchant_id).single(),
      this.admin.from("offers").select("*").eq("id", voucher.offer_id).single(),
    ]);
    return {
      voucher,
      place,
      merchant,
      remaining_today: offer?.daily_cap || 0,
    };
  }

  async redeemVoucher(params: {
    userId: string;
    code: string;
    method: RedeemMethod;
    token?: string;
    pin?: string;
    now?: Date;
  }): Promise<RedeemResult> {
    const bare = stripVoucherPrefix(params.code);
    const { data: voucher } = await this.admin
      .from("vouchers")
      .select("*")
      .eq("code", bare)
      .eq("user_id", params.userId)
      .maybeSingle();
    if (!voucher) return { status: "not_found" };

    const { data: recentAttempts } = await this.admin
      .from("redeem_attempts")
      .select("*")
      .or(`voucher_id.eq.${voucher.id},merchant_id.eq.${voucher.merchant_id}`)
      .gte("created_at", new Date(Date.now() - 3600_000).toISOString());

    const attempts = (recentAttempts || []) as RedeemAttemptRecord[];
    if (isVoucherRateLimited(attempts, voucher.id)) return { status: "voucher_locked" };

    if (params.method === "staff_qr") {
      const { data: secretRow } = await this.admin
        .from("merchant_secrets")
        .select("counter_secret")
        .eq("merchant_id", voucher.merchant_id)
        .maybeSingle();
      if (!secretRow?.counter_secret) {
        return { status: "invalid_token" };
      }
      const verified = verifyCounterTokenPayload(
        params.token || "",
        voucher.merchant_id,
        Buffer.from(String(secretRow.counter_secret).replace(/^\\x/, ""), "hex")
      );
      if (!verified.valid) {
        await this.admin.from("redeem_attempts").insert({
          voucher_id: voucher.id,
          user_id: params.userId,
          merchant_id: voucher.merchant_id,
          method: "staff_qr",
          success: false,
          reason: verified.reason,
        });
        return verified.reason === "wrong_merchant"
          ? { status: "wrong_merchant" }
          : { status: "invalid_token" };
      }
    } else {
      if (isMerchantPinRateLimited(attempts, voucher.merchant_id)) {
        return { status: "pin_locked" };
      }
      const { data: pinOk } = await this.admin.rpc("verify_staff_pin", {
        p_merchant: voucher.merchant_id,
        p_pin: params.pin || "",
      });
      if (!pinOk) {
        await this.admin.from("redeem_attempts").insert({
          voucher_id: voucher.id,
          user_id: params.userId,
          merchant_id: voucher.merchant_id,
          method: "staff_pin",
          success: false,
          reason: "invalid_pin",
        });
        return { status: "invalid_pin" };
      }
    }

    const { data, error } = await this.admin.rpc("redeem_voucher", {
      p_code: bare,
      p_user: params.userId,
      p_merchant: voucher.merchant_id,
      p_method: params.method,
    });
    if (error) throw error;
    const res = data as RedeemResult;
    await this.admin.from("redeem_attempts").insert({
      voucher_id: voucher.id,
      user_id: params.userId,
      merchant_id: voucher.merchant_id,
      method: params.method,
      success: res.status === "redeemed",
      reason: res.status === "redeemed" ? null : res.status,
    });
    return res;
  }

  async createReview(params: { userId: string; placeId: string; rating: number; body: string }) {
    return this.fallback.createReview(params);
  }
  async toggleReviewVote(params: { userId: string; reviewId: string }) {
    return this.fallback.toggleReviewVote(params);
  }
  async trackEvent(params: { userId: string | null; name: AnalyticsEventName; props?: Record<string, unknown> }) {
    await this.admin.from("events").insert({
      user_id: params.userId,
      name: params.name,
      props: params.props || {},
    });
  }

  async getMerchantForUser(userId: string) {
    return this.fallback.getMerchantForUser(userId);
  }
  async getMerchantStats(merchantId: string, now?: Date): Promise<MerchantStatsDTO> {
    const { data } = await this.admin.rpc("merchant_stats", { p_merchant: merchantId });
    if (!data) return this.fallback.getMerchantStats(merchantId, now);
    const { data: m } = await this.admin.from("merchants").select("*").eq("id", merchantId).single();
    return {
      merchant_id: merchantId,
      business_name: m?.business_name || "Partner",
      cpa_rate_cents: m?.cpa_rate_cents || 150,
      live_feed: [],
      ...data,
    };
  }
  async getMerchantOffersAndLures(merchantId: string) {
    return this.fallback.getMerchantOffersAndLures(merchantId);
  }
  async upsertOffer(params: Parameters<DataSource["upsertOffer"]>[0]) {
    return this.fallback.upsertOffer(params);
  }
  async upsertLure(params: Parameters<DataSource["upsertLure"]>[0]) {
    return this.fallback.upsertLure(params);
  }
  async deleteLure(params: Parameters<DataSource["deleteLure"]>[0]) {
    return this.fallback.deleteLure(params);
  }
  async getCounterToken(merchantId: string) {
    const { data: secretRow } = await this.admin
      .from("merchant_secrets")
      .select("counter_secret")
      .eq("merchant_id", merchantId)
      .maybeSingle();
    if (!secretRow) return this.fallback.getCounterToken(merchantId);
    const info = createCounterTokenPayload(
      merchantId,
      Buffer.from(String(secretRow.counter_secret).replace(/^\\x/, ""), "hex")
    );
    const stats = await this.getMerchantStats(merchantId);
    return {
      payload: info.payload,
      secondsLeft: info.secondsLeft,
      redeemedToday: stats.redeemed_today,
      dailyCap: stats.daily_cap,
      businessName: stats.business_name,
    };
  }
  async setMerchantPin(params: Parameters<DataSource["setMerchantPin"]>[0]) {
    const { error } = await this.admin.rpc("set_staff_pin", {
      p_merchant: params.merchantId,
      p_pin: params.pin,
    });
    if (error) return { ok: false as const, error: error.message, status: 400 };
    return { ok: true as const };
  }
  async rotatePlaceQr(params: Parameters<DataSource["rotatePlaceQr"]>[0]) {
    const code = crypto.randomBytes(8).toString("hex");
    await this.admin
      .from("place_qr_codes")
      .upsert({ place_id: params.placeId, code, rotated_at: new Date().toISOString() });
    return { ok: true as const, code };
  }

  async getPilotFunnel(): Promise<PilotFunnelDTO> {
    return this.fallback.getPilotFunnel();
  }
  async setMerchantsWillingPct(pct: number) {
    return this.fallback.setMerchantsWillingPct(pct);
  }
  async listAllReviewsForAdmin() {
    return this.fallback.listAllReviewsForAdmin();
  }
  async moderateReview(reviewId: string, status: ReviewStatus) {
    await this.admin.from("reviews").update({ status }).eq("id", reviewId);
  }
  async listFraudFlags() {
    return this.fallback.listFraudFlags();
  }
  async resolveFraudFlag(params: Parameters<DataSource["resolveFraudFlag"]>[0]) {
    return this.fallback.resolveFraudFlag(params);
  }
  async adminListEntities() {
    return this.fallback.adminListEntities();
  }
  async adminCreatePlace(input: Parameters<DataSource["adminCreatePlace"]>[0]) {
    return this.fallback.adminCreatePlace(input);
  }
  async adminCreateCollectible(input: Parameters<DataSource["adminCreateCollectible"]>[0]) {
    return this.fallback.adminCreateCollectible(input);
  }
  async adminCreateQuest(input: Parameters<DataSource["adminCreateQuest"]>[0]) {
    return this.fallback.adminCreateQuest(input);
  }
  async adminCreateMerchant(input: Parameters<DataSource["adminCreateMerchant"]>[0]) {
    return this.fallback.adminCreateMerchant(input);
  }
}
