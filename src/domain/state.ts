// Business logic: application state – defaults, persistence, and mutations.
// The only module that touches localStorage.
import { LIMIT, LOCALE_STORAGE_KEY, STORAGE_KEY } from "../constants.js";
import { isLocale, t, type Locale } from "../i18n/index.js";
import { clamp } from "../utils/dom.js";
import type { AppState, Config, LogItem, TabId } from "./types.js";

const TABS: TabId[] = ["summary", "log", "vacations"];

/** Default school-year configuration. */
export function defaultConfig(): Config {
  return {
    schoolStart: "2026-09-01",
    schoolEnd: "2027-06-18",
    vacations: [
      { id: "v1", name: "Őszi szünet", start: "2026-10-23", end: "2026-11-01" },
      { id: "v2", name: "Téli szünet", start: "2026-12-19", end: "2027-01-03" },
      { id: "v3", name: "Március 15.", start: "2027-03-15", end: "2027-03-15" },
      {
        id: "v4",
        name: "Tavaszi szünet",
        start: "2027-03-25",
        end: "2027-04-04",
      },
      {
        id: "v5",
        name: "Pünkösdhétfő",
        start: "2027-05-17",
        end: "2027-05-17",
      },
    ],
  };
}

/** Fresh initial application state based on the default config. */
export function initialState(): AppState {
  const d = defaultConfig();
  return {
    activeTab: "log",
    summaryHours: 0,
    logs: [],
    schoolStart: d.schoolStart,
    schoolEnd: d.schoolEnd,
    vacations: d.vacations,
  };
}

/** Load and validate persisted state from localStorage. */
export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState();
    const p = JSON.parse(raw);
    const b = initialState();
    return {
      activeTab: TABS.includes(p.activeTab) ? p.activeTab : b.activeTab,
      summaryHours: clamp(Number(p.summaryHours) || 0, 0, LIMIT),
      logs: Array.isArray(p.logs)
        ? p.logs.filter(
            (x: LogItem) =>
              x && typeof x.date === "string" && Number(x.hours) > 0,
          )
        : [],
      schoolStart: p.schoolStart || b.schoolStart,
      schoolEnd: p.schoolEnd || b.schoolEnd,
      vacations: Array.isArray(p.vacations) ? p.vacations : b.vacations,
    };
  } catch (e) {
    return initialState();
  }
}

/** Persist state to localStorage (silently ignores failures). */
export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {}
}

/** Remove persisted state from localStorage. */
export function clearState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (e) {}
}

/**
 * Load the persisted UI language from its own localStorage key.
 * Deliberately separate from AppState, so export/import never touch it.
 * Returns null when nothing valid is stored.
 */
export function loadLocalePreference(): Locale | null {
  try {
    const raw = localStorage.getItem(LOCALE_STORAGE_KEY);
    return isLocale(raw) ? raw : null;
  } catch (e) {
    return null;
  }
}

/** Persist the UI language (silently ignores failures). */
export function saveLocalePreference(locale: Locale): void {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch (e) {}
}

/** Total logged absence hours. */
export function totalLoggedHours(logs: LogItem[]): number {
  return logs.reduce((s, x) => s + Number(x.hours), 0);
}

/**
 * Add (or increase) a log entry for a date. Hours are clamped to 1..24.
 * Returns true if the entry was added/changed.
 */
export function addLog(
  state: AppState,
  dateISO: string,
  hours: number,
): boolean {
  const h = Math.round(Number(hours) || 0);
  if (!dateISO || !/^\d{4}-\d{2}-\d{2}$/.test(dateISO) || h <= 0) return false;
  const ex = state.logs.find((x) => x.date === dateISO);
  if (ex) ex.hours = clamp(ex.hours + h, 1, 24);
  else state.logs.push({ date: dateISO, hours: clamp(h, 1, 24) });
  return true;
}

/**
 * Change a log entry by delta hours. Removes the entry when it drops to 0.
 * Returns the removed entry (if any), so callers can offer undo.
 */
export function changeLog(
  state: AppState,
  dateISO: string,
  delta: number,
): LogItem | null {
  const item = state.logs.find((x) => x.date === dateISO);
  if (!item) return null;
  if (item.hours + delta <= 0) return removeLog(state, dateISO);
  item.hours = clamp(item.hours + delta, 1, 24);
  return null;
}

/** Remove a log entry and return it (for undo support). */
export function removeLog(state: AppState, dateISO: string): LogItem | null {
  const idx = state.logs.findIndex((x) => x.date === dateISO);
  if (idx === -1) return null;
  const removed = { ...state.logs[idx]! };
  state.logs.splice(idx, 1);
  return removed;
}

/** Update a vacation field, keeping end >= start. */
export function updateVacation(
  state: AppState,
  idx: number,
  field: "name" | "start" | "end",
  value: string,
): void {
  const v = state.vacations[idx];
  if (!v) return;
  v[field] = value;
  if (field === "start" && v.end < value) v.end = value;
}

/** Remove a vacation by index. */
export function removeVacation(state: AppState, idx: number): void {
  state.vacations.splice(idx, 1);
}

/** Append a new vacation starting/ending on the given date. */
export function addVacation(state: AppState, dateISO: string): void {
  state.vacations.push({
    id: "v_" + Date.now(),
    name: t("vac.newName"),
    start: dateISO,
    end: dateISO,
  });
}

/** Reset school-year config (dates + vacations) to defaults. */
export function resetConfig(state: AppState): void {
  const def = defaultConfig();
  state.schoolStart = def.schoolStart;
  state.schoolEnd = def.schoolEnd;
  state.vacations = def.vacations;
}
