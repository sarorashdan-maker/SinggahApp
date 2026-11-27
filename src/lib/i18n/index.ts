import { Locale } from "@/types/quest";
import { Dictionary, en } from "./en";
import { ms } from "./ms";
import { zh } from "./zh";

export type { Dictionary };

const DICTIONARIES: Record<Locale, Dictionary> = { en, ms, zh };

export function getDictionary(locale: Locale = "en"): Dictionary {
  return DICTIONARIES[locale] || en;
}

export function interpolate(
  template: string,
  vars: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (_, key) =>
    vars[key] !== undefined ? String(vars[key]) : `{${key}}`
  );
}
