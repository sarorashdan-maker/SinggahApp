export type Locale = "en" | "ms" | "zh";
export type PlaceKind = "landmark" | "partner";
export type QuestCategory = "heritage" | "food" | "night" | "mixed";
export type OfferType = "free_item" | "percent_off" | "flat_off" | "secret_menu";
export type CheckinMethod = "gps" | "qr";
export type RedeemMethod = "staff_qr" | "staff_pin";
export type ReviewStatus = "pending" | "published" | "rejected";
export type Rarity = "common" | "rare" | "legendary";
export type MerchantRole = "owner" | "staff";
export type DemoPersona = "guest" | "linked_player" | "merchant_owner" | "merchant_staff" | "admin";

export interface Coordinates {
  lat: number;
  lng: number;
  accuracy?: number;
}

export interface Profile {
  id: string;
  display_name: string | null;
  email?: string | null;
  is_anonymous: boolean;
  xp: number;
  locale: Locale;
  is_admin: boolean;
  visitor_type?: "local" | "visitor" | null;
  suspended?: boolean;
  created_at: string;
}

export interface Collectible {
  id: string;
  set_slug: string;
  slug: string;
  name: string;
  lore: string;
  image_url: string;
  model_url: string | null;
  ios_model_url: string | null;
  rarity: Rarity;
  accent_color?: string;
}

export interface Merchant {
  id: string;
  business_name: string;
  category: string;
  cpa_rate_cents: number; // MYR sen (150 = RM1.50)
  billing_status: "trial" | "active" | "paused";
  created_at: string;
}

export interface MerchantMember {
  merchant_id: string;
  user_id: string;
  email?: string;
  role: MerchantRole;
}

export interface Place {
  id: string;
  merchant_id: string | null;
  kind: PlaceKind;
  is_hidden_gem: boolean;
  name: string;
  short_name: string;
  description: string;
  mascot_tip: string | null;
  lat: number;
  lng: number;
  unlock_radius_m: number;
  reveal_radius_m: number;
  is_indoor: boolean;
  collectible_id: string | null;
  xp_reward: number;
  photo_url: string | null;
  is_active: boolean;
}

export interface Offer {
  id: string;
  merchant_id: string;
  place_id: string;
  offer_type: OfferType;
  headline: string;
  terms: string | null;
  discount_value: string | null;
  daily_cap: number;
  max_per_user: number;
  voucher_valid_days: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface LureWindow {
  id: string;
  place_id: string;
  label: string;
  days_of_week: number[]; // 0 = Sun..6 = Sat (MYT)
  start_time: string; // "14:00"
  end_time: string; // "17:00"
  xp_multiplier: number; // 1..3
  is_enabled: boolean;
}

export interface QuestStop {
  quest_id: string;
  place_id: string;
  step_order: number;
  clue_text: string;
  is_rainy_day_pick: boolean;
}

export interface Quest {
  id: string;
  slug: string;
  title: string;
  description: string;
  city: string;
  category: QuestCategory;
  est_minutes: number;
  difficulty: string;
  required_stops: number;
  completion_bonus_xp: number;
  cover_url: string | null;
  is_published: boolean;
  stops: QuestStop[];
}

export interface Checkin {
  id: string;
  user_id: string;
  place_id: string;
  method: CheckinMethod;
  local_date: string; // YYYY-MM-DD MYT
  lat?: number | null;
  lng?: number | null;
  accuracy_m: number | null;
  distance_m: number | null;
  xp_awarded: number;
  lure_multiplier: number;
  is_first_visit: boolean;
  flags: string[];
  created_at: string;
}

export interface UserCollectible {
  user_id: string;
  collectible_id: string;
  place_id: string | null;
  checkin_id: string | null;
  collected_at: string;
}

export interface QuestCompletion {
  user_id: string;
  quest_id: string;
  completed_at: string;
}

export interface Voucher {
  id: string;
  code: string; // 8-char Crockford XXXX-XXXX (prefix added at display)
  user_id: string | null;
  offer_id: string;
  merchant_id: string;
  place_id: string;
  checkin_id: string | null;
  headline_snapshot: string;
  terms_snapshot: string | null;
  discount_snapshot: string | null;
  issued_at: string;
  expires_at: string;
  redeemed_at: string | null;
  redeemed_local_date: string | null;
  redeem_method: RedeemMethod | null;
  cpa_billed_cents: number;
}

export interface Review {
  id: string;
  user_id: string;
  place_id: string;
  checkin_id: string;
  rating: number;
  body: string;
  status: ReviewStatus;
  helpful_count: number;
  created_at: string;
}

export interface PublicReview extends Review {
  reviewer_name: string;
  reviewer_rank: string;
  visited_date: string;
  user_voted?: boolean;
}

export type AnalyticsEventName =
  | "app_open"
  | "quest_start"
  | "stop_unlocked"
  | "quest_complete"
  | "voucher_issued"
  | "voucher_redeemed"
  | "review_submitted"
  | "account_linked"
  | "gps_denied"
  | "camera_denied";

export interface AnalyticsEvent {
  id: number;
  user_id: string | null;
  name: AnalyticsEventName;
  props: Record<string, unknown>;
  created_at: string;
}

export interface NearbyPlaceDTO extends Place {
  distance_m: number | null;
  active_offer: Offer | null;
  lure_active: boolean;
  lure_label: string | null;
  lure_multiplier: number;
  collectible: Collectible | null;
  rating_avg: number | null;
  review_count: number;
  visited: boolean;
  visited_today: boolean;
  remaining_today: number | null;
}

export interface CheckinResult {
  status:
    | "unlocked"
    | "place_not_found"
    | "qr_required"
    | "location_required"
    | "accuracy_too_low"
    | "too_far"
    | "already_checked_in_today"
    | "invalid_qr"
    | "rate_limited"
    | "suspended"
    | "bad_method";
  checkin_id?: string;
  place_id?: string;
  xp?: number;
  lure_multiplier?: number;
  first_visit?: boolean;
  collectible_id?: string | null;
  voucher?: {
    code: string;
    headline: string;
    expires_at: string;
  } | null;
  quests_completed?: string[];
  bonus_xp?: number;
  distance_m?: number;
  accuracy_m?: number;
}

export interface RedeemResult {
  status:
    | "redeemed"
    | "not_found"
    | "wrong_merchant"
    | "already_used"
    | "expired"
    | "cap_reached"
    | "invalid_token"
    | "invalid_pin"
    | "pin_not_set"
    | "voucher_locked"
    | "pin_locked"
    | "account_required";
  redeemed_at?: string;
  remaining_today?: number;
  resets?: string;
  venue_name?: string;
  voucher?: Voucher;
}

export interface MerchantStatsDTO {
  merchant_id: string;
  business_name: string;
  cpa_rate_cents: number;
  qr_checkins: number;
  unique_visitors: number;
  vouchers_issued: number;
  redemptions: number;
  conversion_pct: number;
  accrued_cpa_cents: number;
  redeemed_today: number;
  daily_cap: number;
  avg_rating: number | null;
  review_count: number;
  live_feed: Array<{
    id: string;
    kind: "checkin" | "voucher_issued" | "voucher_redeemed";
    voucher_code: string | null;
    headline: string | null;
    status: string;
    timestamp: string;
  }>;
}

export interface PilotFunnelDTO {
  quest_starts: number;
  quest_completions: number;
  quest_completion_rate_pct: number;
  verified_checkins: number;
  reward_redemptions: number;
  verified_reviews_published: number;
  players_3plus_venues_pct: number;
  guest_to_linked_pct: number;
  merchants_willing_to_pay_pct: number;
  sources: {
    standee_qr: number;
    organic: number;
  };
  audience: {
    local: number;
    visitor: number;
    unknown: number;
  };
}
