// Pure date utilities (no DOM, no app state).
// Month/weekday names and date formatting follow the active i18n locale.
import { DAY_MS, DAYS_EN, DAYS_HU, MONTHS_EN, MONTHS_HU } from "../constants.js";
import { getLocale } from "../i18n/index.js";

/** Parse an ISO date string (YYYY-MM-DD) to a UTC timestamp (ms). NaN if invalid. */
export function parseISO(iso: string): number {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return NaN;
  const parts = iso.split("-").map(Number);
  const y = parts[0]!,
    m = parts[1]!,
    d = parts[2]!;
  return Date.UTC(y, m - 1, d);
}

/** Format a UTC timestamp (ms) as an ISO date string (YYYY-MM-DD). */
export function toISO(utc: number): string {
  const d = new Date(utc);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

/** Format an ISO date in the active locale, e.g. "2026.09.01. (K)" / "2026.09.01. (Tue)". */
export function fmtDate(iso: string, shortYear?: boolean): string {
  const t = parseISO(iso);
  if (isNaN(t)) return iso;
  const d = new Date(t);
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  const days = getLocale() === "en" ? DAYS_EN : DAYS_HU;
  const dow = days[d.getUTCDay()]!;
  return shortYear
    ? `${m}.${day}. (${dow})`
    : `${d.getUTCFullYear()}.${m}.${day}. (${dow})`;
}

/** Today's date as an ISO string in local time. */
export function todayISO(): string {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
}

/** Number of calendar days between two UTC timestamps (inclusive of both ends). */
export function daysBetweenInclusive(sUTC: number, eUTC: number): number {
  return Math.round((eUTC - sUTC) / DAY_MS) + 1;
}

/** Month name (active locale) for a UTC timestamp. */
export function monthName(utc: number): string {
  const months = getLocale() === "en" ? MONTHS_EN : MONTHS_HU;
  return months[new Date(utc).getUTCMonth()]!;
}

/** True if the UTC timestamp falls on a weekend (Sat/Sun). */
export function isWeekend(utc: number): boolean {
  const dow = new Date(utc).getUTCDay();
  return dow === 0 || dow === 6;
}
