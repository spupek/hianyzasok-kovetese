import { describe, it, expect } from "vitest";
import {
  buildExport,
  parseImport,
  applyImport,
  EXPORT_VERSION,
  type ExportGroups,
} from "./transfer.js";
import { initialState } from "./state.js";
import type { AppState } from "./types.js";

const ALL: ExportGroups = { logs: true, vacations: true, schoolConfig: true };

function makeState(overrides: Partial<AppState> = {}): AppState {
  return { ...initialState(), ...overrides };
}

describe("buildExport", () => {
  it("includes all groups when all are selected", () => {
    const state = makeState({
      logs: [{ date: "2026-09-01", hours: 3 }],
      summaryHours: 3,
    });
    const file = buildExport(state, ALL);
    expect(file.version).toBe(EXPORT_VERSION);
    expect(file.logs).toEqual([{ date: "2026-09-01", hours: 3 }]);
    expect(file.summaryHours).toBe(3);
    expect(file.vacations).toHaveLength(state.vacations.length);
    expect(file.schoolConfig).toEqual({
      schoolStart: state.schoolStart,
      schoolEnd: state.schoolEnd,
    });
  });

  it("omits unselected groups entirely", () => {
    const state = makeState();
    const file = buildExport(state, {
      logs: true,
      vacations: false,
      schoolConfig: false,
    });
    expect(file.logs).toBeDefined();
    expect("vacations" in file).toBe(false);
    expect("schoolConfig" in file).toBe(false);
  });

  it("exports an empty vacation list as an empty array", () => {
    const state = makeState({ vacations: [] });
    const file = buildExport(state, {
      logs: false,
      vacations: true,
      schoolConfig: false,
    });
    expect(file.vacations).toEqual([]);
  });

  it("does not mutate the app state", () => {
    const state = makeState({ logs: [{ date: "2026-09-01", hours: 3 }] });
    const file = buildExport(state, ALL);
    (file.logs![0] as { hours: number }).hours = 99;
    expect(state.logs[0]!.hours).toBe(3);
  });
});

describe("parseImport", () => {
  it("rejects non-JSON content", () => {
    expect(parseImport("not json").ok).toBe(false);
    expect(parseImport("").ok).toBe(false);
  });

  it("rejects a file without a version marker", () => {
    expect(parseImport(JSON.stringify({ logs: [] })).ok).toBe(false);
    expect(parseImport(JSON.stringify({ version: 999, logs: [] })).ok).toBe(
      false,
    );
  });

  it("parses a valid file and reports present groups", () => {
    const raw = JSON.stringify({
      version: 1,
      logs: [{ date: "2026-09-01", hours: 3 }],
      vacations: [],
      schoolConfig: { schoolStart: "2026-09-01", schoolEnd: "2027-06-18" },
    });
    const r = parseImport(raw);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.present).toEqual({
      logs: true,
      vacations: true,
      schoolConfig: true,
    });
    expect(r.skipped).toEqual({ logs: 0, vacations: 0 });
  });

  it("treats an empty vacation array as present", () => {
    const r = parseImport(JSON.stringify({ version: 1, vacations: [] }));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.present.vacations).toBe(true);
    expect(r.data.vacations).toEqual([]);
  });

  it("ignores unknown extra fields", () => {
    const r = parseImport(
      JSON.stringify({
        version: 1,
        notes: "hello",
        logs: [{ date: "2026-09-01", hours: 3 }],
      }),
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.logs).toEqual([{ date: "2026-09-01", hours: 3 }]);
  });

  it("skips invalid log entries and counts them", () => {
    const r = parseImport(
      JSON.stringify({
        version: 1,
        logs: [
          { date: "2026-09-01", hours: 3 },
          { date: "not-a-date", hours: 3 },
          { date: "2026-09-02", hours: 0 },
          { date: "2026-09-03", hours: 5 },
        ],
      }),
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.skipped.logs).toBe(2);
    expect(r.data.logs).toEqual([
      { date: "2026-09-01", hours: 3 },
      { date: "2026-09-03", hours: 5 },
    ]);
  });

  it("skips invalid vacation entries and counts them", () => {
    const r = parseImport(
      JSON.stringify({
        version: 1,
        vacations: [
          { id: "v1", name: "Ok", start: "2026-10-23", end: "2026-11-01" },
          {
            id: "v2",
            name: "Bad range",
            start: "2026-11-05",
            end: "2026-11-01",
          },
          { id: "v3", name: "Bad date", start: "xx", end: "2026-11-01" },
        ],
      }),
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.skipped.vacations).toBe(2);
    expect(r.data.vacations).toHaveLength(1);
  });

  it("requires both schoolStart and schoolEnd for schoolConfig", () => {
    const r = parseImport(
      JSON.stringify({
        version: 1,
        schoolConfig: { schoolStart: "2026-09-01" },
      }),
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.present.schoolConfig).toBe(false);
  });
});

describe("applyImport", () => {
  const REPLACE = {
    logs: true,
    vacations: true,
    schoolConfig: true,
    append: false,
  };

  it("replaces the selected groups", () => {
    const state = makeState({
      logs: [{ date: "2026-09-01", hours: 3 }],
      vacations: [
        { id: "v1", name: "Régi", start: "2026-10-23", end: "2026-11-01" },
      ],
    });
    applyImport(
      state,
      {
        version: 1,
        logs: [{ date: "2026-09-05", hours: 6 }],
        vacations: [
          { id: "v9", name: "Új", start: "2027-03-15", end: "2027-03-15" },
        ],
        schoolConfig: { schoolStart: "2026-09-02", schoolEnd: "2027-06-20" },
      },
      REPLACE,
    );
    expect(state.logs).toEqual([{ date: "2026-09-05", hours: 6 }]);
    expect(state.vacations).toEqual([
      { id: "v9", name: "Új", start: "2027-03-15", end: "2027-03-15" },
    ]);
    expect(state.schoolStart).toBe("2026-09-02");
    expect(state.schoolEnd).toBe("2027-06-20");
  });

  it("replaces only the selected groups", () => {
    const state = makeState({
      logs: [{ date: "2026-09-01", hours: 3 }],
      vacations: [
        { id: "v1", name: "Régi", start: "2026-10-23", end: "2026-11-01" },
      ],
    });
    const oldVac = state.vacations;
    applyImport(
      state,
      {
        version: 1,
        logs: [{ date: "2026-09-05", hours: 6 }],
        vacations: [],
        schoolConfig: { schoolStart: "2026-09-02", schoolEnd: "2027-06-20" },
      },
      { logs: true, vacations: false, schoolConfig: false, append: false },
    );
    expect(state.logs).toEqual([{ date: "2026-09-05", hours: 6 }]);
    expect(state.vacations).toBe(oldVac);
    expect(state.schoolStart).toBe("2026-09-01");
  });

  it("replaces vacations with an empty list when the import has none", () => {
    const state = makeState({
      vacations: [
        { id: "v1", name: "Régi", start: "2026-10-23", end: "2026-11-01" },
      ],
    });
    applyImport(
      state,
      {
        version: 1,
        vacations: [],
      },
      { logs: false, vacations: true, schoolConfig: false, append: false },
    );
    expect(state.vacations).toEqual([]);
  });

  it("append mode overwrites same-date entries and adds new ones", () => {
    const state = makeState({
      logs: [{ date: "2026-09-01", hours: 3 }],
    });
    applyImport(
      state,
      {
        version: 1,
        logs: [
          { date: "2026-09-01", hours: 5 },
          { date: "2026-09-02", hours: 2 },
        ],
      },
      { logs: true, vacations: false, schoolConfig: false, append: true },
    );
    expect(state.logs).toEqual([
      { date: "2026-09-01", hours: 5 },
      { date: "2026-09-02", hours: 2 },
    ]);
  });

  it("append mode leaves vacations and school config unchanged", () => {
    const state = makeState();
    const vac = state.vacations;
    applyImport(
      state,
      {
        version: 1,
        logs: [{ date: "2026-09-03", hours: 4 }],
        vacations: [],
        schoolConfig: { schoolStart: "2020-01-01", schoolEnd: "2020-12-31" },
      },
      { logs: true, vacations: false, schoolConfig: false, append: true },
    );
    expect(state.vacations).toBe(vac);
    expect(state.schoolStart).toBe("2026-09-01");
  });

  it("does not share references with the imported data", () => {
    const data = {
      version: 1 as const,
      logs: [{ date: "2026-09-01", hours: 3 }],
    };
    const state = makeState();
    applyImport(state, data, REPLACE);
    state.logs[0]!.hours = 99;
    expect(data.logs[0]!.hours).toBe(3);
  });
});
