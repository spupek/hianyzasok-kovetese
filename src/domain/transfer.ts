// Business logic: export / import of absence data and configuration.
// Pure functions – no DOM, no localStorage access.
import type { AppState, LogItem, Vacation } from "./types.js";

/** Current export file format version. */
export const EXPORT_VERSION = 1;

/** Selectable data groups in an export file. */
export interface ExportGroups {
  logs: boolean;
  vacations: boolean;
  schoolConfig: boolean;
}

/** Shape of a serialized export file. */
export interface ExportFile {
  version: number;
  logs?: LogItem[];
  summaryHours?: number;
  vacations?: Vacation[];
  schoolConfig?: { schoolStart: string; schoolEnd: string };
}

/** Which groups are present (with a valid shape) in a parsed file. */
export interface PresentGroups {
  logs: boolean;
  vacations: boolean;
  schoolConfig: boolean;
}

/** Result of parsing an import file. */
export type ParseResult =
  | {
      ok: true;
      data: ExportFile;
      present: PresentGroups;
      /** Number of invalid entries skipped per group. */
      skipped: { logs: number; vacations: number };
    }
  | { ok: false };

/** Options for applying an import to the app state. */
export interface ImportOptions {
  logs: boolean;
  vacations: boolean;
  schoolConfig: boolean;
  /** Append logs instead of replacing (same-date entries are overwritten). */
  append: boolean;
}

const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

/** True when the string is a syntactically valid ISO date (YYYY-MM-DD). */
function isISODate(v: unknown): v is string {
  return typeof v === "string" && ISO_RE.test(v);
}

/**
 * Build an export file from the app state, including only the selected
 * groups. Empty arrays are still exported so the exact setup can be
 * reproduced on import.
 */
export function buildExport(state: AppState, groups: ExportGroups): ExportFile {
  const file: ExportFile = { version: EXPORT_VERSION };
  if (groups.logs) {
    file.logs = state.logs.map((x) => ({ date: x.date, hours: x.hours }));
    file.summaryHours = state.summaryHours;
  }
  if (groups.vacations) {
    file.vacations = state.vacations.map((v) => ({
      id: v.id,
      name: v.name,
      start: v.start,
      end: v.end,
    }));
  }
  if (groups.schoolConfig) {
    file.schoolConfig = {
      schoolStart: state.schoolStart,
      schoolEnd: state.schoolEnd,
    };
  }
  return file;
}

/** Validate a single log entry; returns a normalized copy or null. */
function validLogEntry(x: unknown): LogItem | null {
  if (!x || typeof x !== "object") return null;
  const e = x as Record<string, unknown>;
  if (!isISODate(e.date)) return null;
  const hours = Number(e.hours);
  if (!Number.isFinite(hours) || hours <= 0) return null;
  return { date: e.date, hours: Math.round(hours) };
}

/** Validate a single vacation entry; returns a normalized copy or null. */
function validVacationEntry(x: unknown): Vacation | null {
  if (!x || typeof x !== "object") return null;
  const e = x as Record<string, unknown>;
  if (!isISODate(e.start) || !isISODate(e.end) || e.end < e.start) return null;
  return {
    id:
      typeof e.id === "string"
        ? e.id
        : "v_" + Math.random().toString(36).slice(2),
    name: typeof e.name === "string" ? e.name : "",
    start: e.start,
    end: e.end,
  };
}

/**
 * Parse and validate a raw import file. Returns ok:false for non-JSON
 * content or a missing/invalid version marker. Unknown extra fields are
 * ignored; invalid individual entries are skipped and counted.
 */
export function parseImport(raw: string): ParseResult {
  let p: unknown;
  try {
    p = JSON.parse(raw);
  } catch {
    return { ok: false };
  }
  if (!p || typeof p !== "object") return { ok: false };
  const obj = p as Record<string, unknown>;
  if (obj.version !== EXPORT_VERSION) return { ok: false };

  const data: ExportFile = { version: EXPORT_VERSION };
  const skipped = { logs: 0, vacations: 0 };

  if (Array.isArray(obj.logs)) {
    const logs: LogItem[] = [];
    for (const x of obj.logs) {
      const v = validLogEntry(x);
      if (v) logs.push(v);
      else skipped.logs++;
    }
    data.logs = logs;
    data.summaryHours =
      typeof obj.summaryHours === "number" && Number.isFinite(obj.summaryHours)
        ? obj.summaryHours
        : undefined;
  }

  if (Array.isArray(obj.vacations)) {
    const vacations: Vacation[] = [];
    for (const x of obj.vacations) {
      const v = validVacationEntry(x);
      if (v) vacations.push(v);
      else skipped.vacations++;
    }
    data.vacations = vacations;
  }

  const sc = obj.schoolConfig;
  if (
    sc &&
    typeof sc === "object" &&
    isISODate((sc as Record<string, unknown>).schoolStart) &&
    isISODate((sc as Record<string, unknown>).schoolEnd)
  ) {
    const s = sc as { schoolStart: string; schoolEnd: string };
    data.schoolConfig = { schoolStart: s.schoolStart, schoolEnd: s.schoolEnd };
  }

  return {
    ok: true,
    data,
    present: {
      logs: Array.isArray(obj.logs),
      vacations: Array.isArray(obj.vacations),
      schoolConfig: !!data.schoolConfig,
    },
    skipped,
  };
}

/**
 * Apply an import to the app state. Selected groups are replaced; in append
 * mode (logs only) same-date entries are overwritten and new dates added.
 * Returns the number of skipped invalid entries.
 */
export function applyImport(
  state: AppState,
  data: ExportFile,
  opts: ImportOptions,
): { skipped: { logs: number; vacations: number } } {
  const skipped = { logs: 0, vacations: 0 };

  if (opts.logs && data.logs) {
    if (opts.append) {
      for (const item of data.logs) {
        const ex = state.logs.find((x) => x.date === item.date);
        if (ex) ex.hours = item.hours;
        else state.logs.push({ ...item });
      }
    } else {
      state.logs = data.logs.map((x) => ({ ...x }));
    }
    if (typeof data.summaryHours === "number") {
      state.summaryHours = data.summaryHours;
    }
  }

  if (opts.vacations && data.vacations) {
    state.vacations = data.vacations.map((v) => ({ ...v }));
  }

  if (opts.schoolConfig && data.schoolConfig) {
    state.schoolStart = data.schoolConfig.schoolStart;
    state.schoolEnd = data.schoolConfig.schoolEnd;
  }

  return { skipped };
}
