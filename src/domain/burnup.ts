// Business logic: burn-up chart data (cumulative absence hours per logged day).
// Pure functions – no DOM, no global state.
import { LIMIT } from "../constants.js";
import { t } from "../i18n/index.js";
import { fmtDate, parseISO } from "../utils/date.js";
import type { Calendar, LogItem, Prediction } from "./types.js";

export interface BurnupPoint {
  iso: string;
  utc: number;
  /** Raw cumulative hours (may exceed LIMIT). */
  cumulative: number;
  /** Cumulative hours clamped to LIMIT for display. */
  clamped: number;
  /** Clamped hours as a 0..1 ratio of LIMIT. */
  ratio: number;
}

export interface BurnupEstimate {
  iso: string;
  utc: number;
  /** Estimated total hours at the end of the school year. */
  hours: number;
  /** Hours clamped to LIMIT for display. */
  clamped: number;
  /** Clamped hours as a 0..1 ratio of LIMIT. */
  ratio: number;
  /** Whether this is a full-year or recent-only estimate. */
  kind?: "full" | "recent";
}

/**
 * Build cumulative burn-up points, one per logged day, sorted by date.
 * Hours above LIMIT are clamped for display but the raw cumulative is kept.
 */
export function computeBurnupPoints(
  cal: Calendar,
  logs: LogItem[],
): BurnupPoint[] {
  const byDate = new Map<string, number>();
  logs.forEach((l) => {
    byDate.set(l.date, (byDate.get(l.date) ?? 0) + Number(l.hours || 0));
  });

  const dates = [...byDate.keys()].sort((a, b) => a.localeCompare(b));
  let cumulative = 0;

  return dates.map((iso) => {
    cumulative += byDate.get(iso)!;
    const clamped = Math.min(cumulative, LIMIT);
    return {
      iso,
      utc: parseISO(iso),
      cumulative,
      clamped,
      ratio: clamped / LIMIT,
    };
  });
}

/**
 * Compute the estimation point for the burn-up chart.
 * Returns null if there's no valid estimation date or hours.
 */
export function computeBurnupEstimate(
  cal: Calendar,
  pred: Prediction,
  kind: "full" | "recent" = "full",
): BurnupEstimate | null {
  if (!pred.hasData || !pred.estimateDate || pred.expected === undefined) {
    return null;
  }

  const iso = pred.estimateDate;
  const utc = parseISO(iso);
  if (isNaN(utc)) return null;

  const hours = pred.expected;
  const clamped = Math.min(hours, LIMIT);

  return {
    iso,
    utc,
    hours,
    clamped,
    ratio: clamped / LIMIT,
    kind,
  };
}

/**
 * Build the tooltip text for a burn-up marker: date, accumulated hours
 * and the percentage of the LIMIT. Pure function – returns a string only.
 */
export function burnupTooltipText(
  iso: string,
  hours: number,
  ratio: number,
): string {
  const pct = Math.round(ratio * 100);
  return t("burnup.tooltip", {
    date: fmtDate(iso),
    hours: formatHours(hours),
    pct,
  });
}

/** Format hours without trailing ".0" for whole numbers. */
function formatHours(h: number): string {
  return Number.isInteger(h) ? String(h) : String(Math.round(h * 10) / 10);
}

/**
 * Return a gradient color based on how much of the LIMIT has been used.
 * 0% → green, 50% → amber, 100%+ → red.
 */
export function burnupGradientColor(totalLogged: number): string {
  const ratio = Math.min(1, Math.max(0, totalLogged / LIMIT));
  if (ratio < 0.5) {
    // green → amber
    return interpolateColor("#10b981", "#f59e0b", ratio / 0.5);
  }
  // amber → red
  return interpolateColor("#f59e0b", "#ef4444", (ratio - 0.5) / 0.5);
}

/** Linearly interpolate between two hex colors, t in 0..1. */
function interpolateColor(a: string, b: string, t: number): string {
  const ah = parseInt(a.slice(1), 16);
  const bh = parseInt(b.slice(1), 16);
  const ar = (ah >> 16) & 255,
    ag = (ah >> 8) & 255,
    ab = ah & 255;
  const br = (bh >> 16) & 255,
    bg = (bh >> 8) & 255,
    bb = bh & 255;
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return `#${((r << 16) | (g << 8) | bl).toString(16).padStart(6, "0")}`;
}
