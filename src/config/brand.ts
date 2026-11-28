export const BRAND = {
  appName: process.env.NEXT_PUBLIC_APP_NAME || "Singgah",
  voucherPrefix: (process.env.NEXT_PUBLIC_VOUCHER_PREFIX || "SG").toUpperCase(),
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  mapStyleUrl: process.env.NEXT_PUBLIC_MAP_STYLE_URL || "/map-style.json",
  devToolsEnabled: process.env.NEXT_PUBLIC_ENABLE_DEV_TOOLS === "true",
  currencyCode: process.env.NEXT_PUBLIC_CURRENCY_CODE || "MYR",
  currencySymbol: process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || "MYR",
  city: "Kuching",
  region: "Sarawak",
  colors: {
    bg: "#090D16",
    surface: "#111827",
    primary: "#F59E0B",
    accent: "#14B8A6",
  },
} as const;

export function formatVoucherCode(rawCode: string): string {
  const clean = rawCode.trim().toUpperCase();
  if (clean.startsWith(`${BRAND.voucherPrefix}-`)) return clean;
  return `${BRAND.voucherPrefix}-${clean}`;
}

export function stripVoucherPrefix(input: string): string {
  const clean = input.trim().toUpperCase();
  const prefix = `${BRAND.voucherPrefix}-`;
  return clean.startsWith(prefix) ? clean.slice(prefix.length) : clean;
}

/** Formats MYR sen (stored in *_cents columns per schema) as "MYR 1.50" */
export function formatMYR(sen: number): string {
  return `${BRAND.currencySymbol} ${(sen / 100).toFixed(2)}`;
}
