// Minimal i18n module: typed message keys + {param} interpolation.
// Pure functions – no DOM, no global state. Dictionaries live in ./hu.ts / ./en.ts.
import { EN } from "./en.js";
import { HU } from "./hu.js";

export type Locale = "hu" | "en";

/** All message keys, derived from the Hungarian dictionary. */
export type MessageKey = keyof typeof HU;

const dictionaries: Record<Locale, Record<MessageKey, string>> = {
  hu: HU,
  en: EN,
};

/** Supported locales in selector order, with their native display names. */
export const LOCALES: { id: Locale; label: string }[] = [
  { id: "hu", label: "Magyar" },
  { id: "en", label: "English" },
];

let currentLocale: Locale = "hu";

/** Set the active locale (defaults to "hu"). */
export function setLocale(locale: Locale): void {
  currentLocale = locale;
}

/** Get the active locale. */
export function getLocale(): Locale {
  return currentLocale;
}

/** True if the value is a supported locale. */
export function isLocale(v: unknown): v is Locale {
  return v === "hu" || v === "en";
}

/**
 * Detect a locale from a browser language tag (e.g. navigator.language).
 * Matches the primary subtag; falls back to Hungarian for unknown tags.
 */
export function detectLocale(browserLang: string | undefined): Locale {
  const primary = (browserLang ?? "").toLowerCase().split("-")[0];
  for (const { id } of LOCALES) {
    if (primary === id) return id;
  }
  return "hu";
}

/**
 * Translate a message key, replacing {name} placeholders with params.
 * Unknown placeholders are left as-is so mistakes are visible.
 */
export function t(
  key: MessageKey,
  params?: Record<string, string | number>,
): string {
  let msg = dictionaries[currentLocale][key];
  if (params) {
    for (const [name, value] of Object.entries(params)) {
      msg = msg.replaceAll(`{${name}}`, String(value));
    }
  }
  return msg;
}
