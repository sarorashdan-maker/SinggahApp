import { Offer, Voucher } from "@/types/quest";
import { getMytParts } from "./lure";

/**
 * Counts redemptions for an offer on the current Malaysian calendar day (UTC+8).
 * Mirrors SQL `vouchers.redeemed_local_date = myt_today()`.
 */
export function countRedeemedTodayMyt(
  vouchers: Pick<Voucher, "offer_id" | "redeemed_local_date">[],
  offerId: string,
  at: Date = new Date()
): number {
  const { localDate } = getMytParts(at);
  return vouchers.filter(
    (v) => v.offer_id === offerId && v.redeemed_local_date === localDate
  ).length;
}

export function getRemainingDailyCap(
  offer: Pick<Offer, "id" | "daily_cap">,
  vouchers: Pick<Voucher, "offer_id" | "redeemed_local_date">[],
  at: Date = new Date()
): number {
  const used = countRedeemedTodayMyt(vouchers, offer.id, at);
  return Math.max(0, offer.daily_cap - used);
}

export function isVoucherExpired(
  voucher: Pick<Voucher, "expires_at">,
  at: Date = new Date()
): boolean {
  return new Date(voucher.expires_at).getTime() < at.getTime();
}
