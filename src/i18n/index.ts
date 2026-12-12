// Minimal i18n module: typed message keys + {param} interpolation.
// Pure functions – no DOM, no global state. Dictionaries live in ./hu.ts.
import { HU } from "./hu.js";

export type Locale = "hu";

/** All message keys, derived from the Hungarian dictionary. */
export type MessageKey = keyof typeof HU;

const dictionaries: Record<Locale, Record<MessageKey, string>> = {
  hu: HU,
};

let currentLocale: Locale = "hu";

/** Set the active locale (defaults to "hu"). */
export function setLocale(locale: Locale): void {
  currentLocale = locale;
}

/** Get the active locale. */
export function getLocale(): Locale {
  return currentLocale;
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
