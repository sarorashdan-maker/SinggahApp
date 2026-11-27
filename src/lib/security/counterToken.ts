import crypto from "crypto";

const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const WINDOW_SECONDS = 30;

function toBase32(buf: Buffer, length: number): string {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += CROCKFORD[(value >>> (bits - 5)) & 31];
      bits -= 5;
      if (output.length >= length) return output;
    }
  }
  return output.slice(0, length);
}

export function getCounterWindow(nowMs: number = Date.now()): number {
  return Math.floor(nowMs / 1000 / WINDOW_SECONDS);
}

export function getSecondsRemainingInWindow(nowMs: number = Date.now()): number {
  const sec = Math.floor(nowMs / 1000);
  return WINDOW_SECONDS - (sec % WINDOW_SECONDS);
}

/**
 * Generates server-side rotating staff counter token:
 * window = floor(unix_seconds / 30)
 * token = base32(HMAC_SHA256(counter_secret, merchant_id + ':' + window))[0:10]
 * payload = RDM:<merchant_id>:<window>:<token>
 */
export function createCounterTokenPayload(
  merchantId: string,
  secretHexOrBuf: string | Buffer,
  nowMs: number = Date.now()
): { payload: string; window: number; token: string; secondsLeft: number } {
  const win = getCounterWindow(nowMs);
  const key =
    typeof secretHexOrBuf === "string"
      ? Buffer.from(secretHexOrBuf, "hex")
      : secretHexOrBuf;
  const hmac = crypto
    .createHmac("sha256", key)
    .update(`${merchantId}:${win}`)
    .digest();
  const token = toBase32(hmac, 10);
  return {
    payload: `RDM:${merchantId}:${win}:${token}`,
    window: win,
    token,
    secondsLeft: getSecondsRemainingInWindow(nowMs),
  };
}

export function parseCounterTokenPayload(payload: string): {
  merchantId: string;
  window: number;
  token: string;
} | null {
  const trimmed = payload.trim();
  const parts = trimmed.split(":");
  if (parts.length !== 4 || parts[0] !== "RDM") return null;
  const merchantId = parts[1];
  const win = Number(parts[2]);
  const token = parts[3].toUpperCase();
  if (!merchantId || !Number.isInteger(win) || token.length !== 10) return null;
  return { merchantId, window: win, token };
}

/**
 * Verifies rotating counter token against current window OR previous window (max 60s old).
 */
export function verifyCounterTokenPayload(
  payload: string,
  expectedMerchantId: string,
  secretHexOrBuf: string | Buffer,
  nowMs: number = Date.now()
): { valid: boolean; reason?: "malformed" | "wrong_merchant" | "expired" | "bad_sig"; merchantId?: string } {
  const parsed = parseCounterTokenPayload(payload);
  if (!parsed) return { valid: false, reason: "malformed" };
  if (parsed.merchantId !== expectedMerchantId) {
    return { valid: false, reason: "wrong_merchant", merchantId: parsed.merchantId };
  }

  const currentWindow = getCounterWindow(nowMs);
  if (parsed.window < currentWindow - 1 || parsed.window > currentWindow) {
    return { valid: false, reason: "expired", merchantId: parsed.merchantId };
  }

  const key =
    typeof secretHexOrBuf === "string"
      ? Buffer.from(secretHexOrBuf, "hex")
      : secretHexOrBuf;
  const expected = toBase32(
    crypto
      .createHmac("sha256", key)
      .update(`${parsed.merchantId}:${parsed.window}`)
      .digest(),
    10
  );

  const a = Buffer.from(parsed.token);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, reason: "bad_sig", merchantId: parsed.merchantId };
  }
  return { valid: true, merchantId: parsed.merchantId };
}
