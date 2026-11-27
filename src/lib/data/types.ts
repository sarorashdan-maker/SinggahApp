import {
  AnalyticsEventName,
  Checkin,
  CheckinResult,
  Collectible,
  Coordinates,
  Locale,
  LureWindow,
  Merchant,
  MerchantRole,
  MerchantStatsDTO,
  NearbyPlaceDTO,
  Offer,
  PilotFunnelDTO,
  Place,
  Profile,
  PublicReview,
  Quest,
  QuestCompletion,
  RedeemMethod,
  RedeemResult,
  ReviewStatus,
  UserCollectible,
  Voucher,
} from "@/types/quest";

export interface DataSource {
  readonly mode: "mock" | "supabase";

  getProfile(userId: string): Promise<Profile | null>;
  updateProfile(
    userId: string,
    patch: { display_name?: string; locale?: Locale; visitor_type?: "local" | "visitor" | null }
  ): Promise<Profile>;
  linkAccount(userId: string, email: string, visitorType?: "local" | "visitor"): Promise<Profile>;
  deleteAccount(userId: string): Promise<void>;

  listQuests(includeUnpublished?: boolean): Promise<Quest[]>;
  getQuestBySlug(slug: string): Promise<Quest | null>;
  listCollectibles(): Promise<Collectible[]>;

  getNearbyPlaces(params: {
    userId: string;
    coords: Coordinates | null;
    now?: Date;
  }): Promise<NearbyPlaceDTO[]>;

  getPlaceDetail(params: {
    placeId: string;
    userId: string;
    now?: Date;
  }): Promise<{
    place: NearbyPlaceDTO;
    reviews: PublicReview[];
    canReview: boolean;
    hasReviewed: boolean;
  } | null>;

  checkinByGps(params: {
    userId: string;
    placeId: string;
    lat: number;
    lng: number;
    accuracy: number;
    now?: Date;
  }): Promise<CheckinResult>;

  checkinByQr(params: {
    userId: string;
    code: string;
    lat?: number | null;
    lng?: number | null;
    accuracy?: number | null;
    now?: Date;
  }): Promise<CheckinResult>;

  getPassport(userId: string, now?: Date): Promise<{
    profile: Profile;
    checkins: Checkin[];
    collectibles: Collectible[];
    userCollectibles: UserCollectible[];
    questCompletions: QuestCompletion[];
    vouchers: Array<Voucher & { place_name: string; remaining_today: number | null }>;
  }>;

  getVoucherDetail(code: string, userId: string, now?: Date): Promise<{
    voucher: Voucher;
    place: Place;
    merchant: Merchant;
    remaining_today: number;
  } | null>;

  redeemVoucher(params: {
    userId: string;
    code: string;
    method: RedeemMethod;
    token?: string;
    pin?: string;
    now?: Date;
  }): Promise<RedeemResult>;

  createReview(params: {
    userId: string;
    placeId: string;
    rating: number;
    body: string;
  }): Promise<{ ok: true; review: PublicReview } | { ok: false; error: string; status: number }>;

  toggleReviewVote(params: {
    userId: string;
    reviewId: string;
  }): Promise<{ helpful_count: number; voted: boolean }>;

  trackEvent(params: {
    userId: string | null;
    name: AnalyticsEventName;
    props?: Record<string, unknown>;
  }): Promise<void>;

  // Merchant surface
  getMerchantForUser(userId: string): Promise<{
    merchant: Merchant;
    role: MerchantRole;
    places: Place[];
  } | null>;
  getMerchantStats(merchantId: string, now?: Date): Promise<MerchantStatsDTO>;
  getMerchantOffersAndLures(merchantId: string): Promise<{
    offers: Offer[];
    lures: LureWindow[];
    qrCodes: Record<string, string>;
    hasPin: boolean;
  }>;
  upsertOffer(params: {
    actorUserId: string;
    merchantId: string;
    placeId: string;
    offer: Partial<Offer> & { headline: string; offer_type: Offer["offer_type"] };
  }): Promise<{ ok: true; offer: Offer } | { ok: false; error: string; status: number }>;
  upsertLure(params: {
    actorUserId: string;
    merchantId: string;
    placeId: string;
    lure: Partial<LureWindow> & {
      label: string;
      days_of_week: number[];
      start_time: string;
      end_time: string;
      xp_multiplier: number;
    };
  }): Promise<{ ok: true; lure: LureWindow } | { ok: false; error: string; status: number }>;
  deleteLure(params: {
    actorUserId: string;
    merchantId: string;
    lureId: string;
  }): Promise<{ ok: boolean; error?: string }>;
  getCounterToken(merchantId: string, now?: Date): Promise<{
    payload: string;
    secondsLeft: number;
    redeemedToday: number;
    dailyCap: number;
    businessName: string;
  }>;
  setMerchantPin(params: {
    actorUserId: string;
    merchantId: string;
    pin: string;
  }): Promise<{ ok: true } | { ok: false; error: string; status: number }>;
  rotatePlaceQr(params: {
    actorUserId: string;
    merchantId: string;
    placeId: string;
  }): Promise<{ ok: true; code: string } | { ok: false; error: string; status: number }>;

  // Admin surface
  getPilotFunnel(): Promise<PilotFunnelDTO>;
  setMerchantsWillingPct(pct: number): Promise<number>;
  listAllReviewsForAdmin(): Promise<Array<PublicReview & { place_name: string }>>;
  moderateReview(reviewId: string, status: ReviewStatus): Promise<void>;
  listFraudFlags(): Promise<
    Array<{
      checkin: Checkin;
      place_name: string;
      user_name: string;
      user_suspended: boolean;
      voucher: Voucher | null;
    }>
  >;
  resolveFraudFlag(params: {
    checkinId: string;
    action: "dismiss" | "void_voucher" | "suspend_user";
  }): Promise<void>;
  adminListEntities(): Promise<{
    places: Place[];
    quests: Quest[];
    collectibles: Collectible[];
    merchants: Merchant[];
  }>;
  adminCreatePlace(input: Omit<Place, "id"> & { quest_id?: string; clue_text?: string; is_rainy_day_pick?: boolean }): Promise<Place>;
  adminCreateCollectible(input: Omit<Collectible, "id">): Promise<Collectible>;
  adminCreateQuest(input: Omit<Quest, "id" | "stops">): Promise<Quest>;
  adminCreateMerchant(input: Omit<Merchant, "id" | "created_at">): Promise<Merchant>;
}
