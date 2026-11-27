const CROCKFORD_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const VOUCHER_REGEX = /^[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/;
const WEAK_PINS = new Set(["0000", "1111", "1234", "2222", "4321", "9999"]);

/**
 * Generates an 8-character Crockford base32 code (`XXXX-XXXX`), matching SQL generate_voucher_code().
 */
export function generateCrockfordVoucherCode(): string {
  const bytes = new Uint8Array(8);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 8; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let out = "";
  for (let i = 0; i < 8; i++) {
    out += CROCKFORD_ALPHABET[bytes[i] % 32];
  }
  return `${out.slice(0, 4)}-${out.slice(4, 8)}`;
}

export function isValidVoucherCodeFormat(code: string): boolean {
  return VOUCHER_REGEX.test(code.trim().toUpperCase());
}

export function validateStaffPinFormat(pin: string): {
  valid: boolean;
  reason?: string;
} {
  if (!/^\d{4}$/.test(pin)) {
    return { valid: false, reason: "PIN must be exactly 4 digits." };
  }
  if (WEAK_PINS.has(pin)) {
    return { valid: false, reason: "Choose a stronger PIN (avoid 0000, 1234, 9999, etc.)." };
  }
  return { valid: true };
}
