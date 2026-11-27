export interface RedeemAttemptRecord {
  voucher_id: string | null;
  user_id: string | null;
  merchant_id: string | null;
  method: "staff_qr" | "staff_pin";
  success: boolean;
  reason: string | null;
  created_at: string;
}

export const VOUCHER_FAIL_LIMIT = 5;
export const VOUCHER_LOCK_WINDOW_MS = 15 * 60 * 1000;
export const MERCHANT_PIN_FAIL_LIMIT = 20;
export const MERCHANT_PIN_LOCK_WINDOW_MS = 60 * 60 * 1000;
export const CHECKIN_RATE_LIMIT_PER_MIN = 30;

/**
 * Pure evaluators over persistent `redeem_attempts` rows (works identically for Postgres and Mock).
 */
export function isVoucherRateLimited(
  attempts: RedeemAttemptRecord[],
  voucherId: string,
  nowMs: number = Date.now()
): boolean {
  const cutoff = nowMs - VOUCHER_LOCK_WINDOW_MS;
  const failures = attempts.filter(
    (a) =>
      a.voucher_id === voucherId &&
      !a.success &&
      new Date(a.created_at).getTime() >= cutoff
  );
  return failures.length >= VOUCHER_FAIL_LIMIT;
}

export function isMerchantPinRateLimited(
  attempts: RedeemAttemptRecord[],
  merchantId: string,
  nowMs: number = Date.now()
): boolean {
  const cutoff = nowMs - MERCHANT_PIN_LOCK_WINDOW_MS;
  const failures = attempts.filter(
    (a) =>
      a.merchant_id === merchantId &&
      a.method === "staff_pin" &&
      !a.success &&
      new Date(a.created_at).getTime() >= cutoff
  );
  return failures.length >= MERCHANT_PIN_FAIL_LIMIT;
}

const checkinHits = new Map<string, number[]>();

export function checkCheckinRateLimit(
  userId: string,
  nowMs: number = Date.now()
): boolean {
  const cutoff = nowMs - 60_000;
  const recent = (checkinHits.get(userId) || []).filter((t) => t >= cutoff);
  if (recent.length >= CHECKIN_RATE_LIMIT_PER_MIN) {
    checkinHits.set(userId, recent);
    return false;
  }
  recent.push(nowMs);
  checkinHits.set(userId, recent);
  return true;
}
