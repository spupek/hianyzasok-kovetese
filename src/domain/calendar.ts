// Business logic: build the active-school-day calendar (excluding weekends
// and vacations) from a config. Pure function – no DOM, no global state.
import { DAY_MS, SEASON_W } from "../constants.js";
import {
  daysBetweenInclusive,
  isWeekend,
  monthNameHu,
  parseISO,
  toISO,
  todayISO,
} from "../utils/date.js";
import { clamp } from "../utils/dom.js";
import type { ActiveDay, Calendar, Config } from "./types.js";

/**
 * Build the calendar of active teaching days for the given config.
 * Falls back to the default config dates if the range is invalid.
 */
export function buildCalendar(config: Config): Calendar {
  let sUTC = parseISO(config.schoolStart);
  let eUTC = parseISO(config.schoolEnd);
  if (isNaN(sUTC) || isNaN(eUTC) || eUTC <= sUTC) {
    // Invalid range: clamp to a minimal valid window.
    sUTC = parseISO("2026-09-01");
    eUTC = parseISO("2027-06-18");
  }

  const calDays = Math.min(500, daysBetweenInclusive(sUTC, eUTC));
  const vacs = config.vacations
    .map((v) => ({
      name: v.name || "Szünet",
      s: parseISO(v.start),
      e: parseISO(v.end),
    }))
    .filter((v) => !isNaN(v.s) && !isNaN(v.e) && v.e >= v.s)
    .sort((a, b) => a.s - b.s);

  const activeDays: ActiveDay[] = [];
  const activeSet = new Set<string>();
  const beforeCount: number[] = [];
  const weekStarts: number[] = [];
  const months: Array<{ name: string; startAct: number; endAct: number }> = [];

  let monIdx = 0,
    curWeek = -1,
    curMKey: string | null = null;

  for (let i = 0; i < calDays; i++) {
    const t = sUTC + i * DAY_MS;
    const d = new Date(t);
    const dow = d.getUTCDay();
    if (i > 0 && dow === 1) monIdx++;

    const mKey = `${d.getUTCFullYear()}-${d.getUTCMonth()}`;
    if (mKey !== curMKey) {
      if (months.length) months[months.length - 1]!.endAct = activeDays.length;
      months.push({
        name: monthNameHu(t),
        startAct: activeDays.length,
        endAct: activeDays.length,
      });
      curMKey = mKey;
    }

    beforeCount[i] = activeDays.length;
    const inVac = vacs.some((v) => t >= v.s && t <= v.e);

    if (!isWeekend(t) && !inVac) {
      if (monIdx !== curWeek) {
        weekStarts.push(activeDays.length);
        curWeek = monIdx;
      }
      const iso = toISO(t);
      activeSet.add(iso);
      activeDays.push({
        utc: t,
        iso,
        weight: SEASON_W[d.getUTCMonth()] || 1.0,
      });
    }
  }

  beforeCount[calDays] = activeDays.length;
  if (months.length) months[months.length - 1]!.endAct = activeDays.length;
  weekStarts.push(activeDays.length);

  const collapsed: Array<{ name: string; pos: number }> = [];
  vacs.forEach((v) => {
    if (daysBetweenInclusive(v.s, v.e) >= 3 && v.e >= sUTC && v.s <= eUTC) {
      const idx = clamp(Math.round((v.s - sUTC) / DAY_MS), 0, calDays);
      const pos = beforeCount[idx]!;
      if (pos > 0 && pos < activeDays.length)
        collapsed.push({ name: v.name, pos });
    }
  });

  const tISO = todayISO();
  const tUTC = parseISO(tISO);
  let elapsed = 0;
  if (tUTC > eUTC) elapsed = activeDays.length;
  else if (tUTC >= sUTC) {
    for (const ad of activeDays) {
      if (ad.utc <= tUTC) elapsed++;
      else break;
    }
  }

  return {
    sUTC,
    eUTC,
    totalActive: activeDays.length,
    activeDays,
    activeSet,
    weekStarts,
    months: months.filter((m) => m.endAct > m.startAct),
    collapsed,
    tISO,
    tUTC,
    elapsed,
  };
}
