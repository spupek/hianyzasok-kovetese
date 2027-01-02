import { describe, it, expect } from "vitest";
import { computeStatus, computeDateChips, sortedLogs } from "./logic.js";
import { LIMIT, DAY_MS } from "../constants.js";
import type { Calendar, LogItem, Prediction } from "./types.js";

// Helper to create a minimal Calendar object for testing
function createMockCalendar(overrides: Partial<Calendar> = {}): Calendar {
  const sUTC = Date.UTC(2026, 8, 1); // Sep 1, 2026
  const eUTC = Date.UTC(2027, 5, 18); // Jun 18, 2027
  const tUTC = Date.UTC(2026, 11, 11); // Dec 11, 2026

  return {
    sUTC,
    eUTC,
    totalActive: 180,
    activeDays: [
      { utc: sUTC, iso: "2026-09-01", weight: 1.0 },
      { utc: sUTC + DAY_MS, iso: "2026-09-02", weight: 1.0 },
      { utc: tUTC, iso: "2026-12-11", weight: 1.0 },
    ],
    activeSet: new Set(["2026-09-01", "2026-09-02", "2026-12-11"]),
    weekStarts: [0, 5],
    months: [
      { name: "Szeptember", startAct: 0, endAct: 20 },
      { name: "December", startAct: 60, endAct: 80 },
    ],
    collapsed: [],
    tISO: "2026-12-11",
    tUTC,
    elapsed: 70,
    ...overrides,
  };
}

describe("computeStatus", () => {
  it("returns correct header subtitle", () => {
    const cal = createMockCalendar();
    const pred: Prediction = { hasData: false, totalLogged: 0 };
    const result = computeStatus(cal, 0, pred, "summary");

    expect(result.headerSub).toContain("Tanítási év:");
    expect(result.headerSub).toContain("2026.12.11.");
    expect(result.headerSub).toContain("2027.06.18.");
  });

  it("calculates KPIs correctly", () => {
    const cal = createMockCalendar({ elapsed: 90, totalActive: 180 });
    const pred: Prediction = { hasData: false, totalLogged: 0 };
    const result = computeStatus(cal, 50, pred, "summary");

    expect(result.kpis).toHaveLength(4);
    expect(result.kpis[0]!.label).toBe("Mai dátum");
    expect(result.kpis[0]!.value).toContain("2026.12.11.");
    expect(result.kpis[1]!.label).toBe("Eltelt tanítási nap");
    expect(result.kpis[1]!.value).toBe("90 / 180 (50.0%)");
    expect(result.kpis[2]!.label).toContain("Mulasztott órák");
    expect(result.kpis[2]!.value).toContain("50 / 250");
    expect(result.kpis[3]!.label).toBe("Időarányos határ ma");
  });

  it("shows danger message when limit exceeded", () => {
    const cal = createMockCalendar();
    const pred: Prediction = { hasData: false, totalLogged: 0 };
    const result = computeStatus(cal, LIMIT + 10, pred, "summary");

    expect(result.messages).toHaveLength(1);
    expect(result.messages[0]!.cls).toBe("danger");
    expect(result.messages[0]!.icon).toBe("⛔");
    expect(result.messages[0]!.txt).toContain("Elérte vagy meghaladta");
  });

  it("shows warning when absence rate exceeds time rate", () => {
    const cal = createMockCalendar({ elapsed: 50, totalActive: 180 });
    const pred: Prediction = { hasData: false, totalLogged: 0 };
    // 50/180 = 27.8% time elapsed, but 100/250 = 40% absences
    const result = computeStatus(cal, 100, pred, "summary");

    expect(result.messages).toHaveLength(1);
    expect(result.messages[0]!.cls).toBe("danger");
    expect(result.messages[0]!.icon).toBe("⚠️");
    expect(result.messages[0]!.txt).toContain("megelőzte");
  });

  it("shows OK message when within safe bounds", () => {
    const cal = createMockCalendar({ elapsed: 100, totalActive: 180 });
    const pred: Prediction = { hasData: false, totalLogged: 0 };
    // 100/180 = 55.6% time elapsed, 50/250 = 20% absences
    const result = computeStatus(cal, 50, pred, "summary");

    expect(result.messages).toHaveLength(1);
    expect(result.messages[0]!.cls).toBe("ok");
    expect(result.messages[0]!.icon).toBe("✅");
    expect(result.messages[0]!.txt).toContain("Időarányos sávon belül");
  });

  it("shows prediction alert when expected exceeds limit", () => {
    const cal = createMockCalendar();
    const pred: Prediction = {
      hasData: true,
      totalLogged: 100,
      expected: 260,
      upper85: 280,
      lower85: 240,
      hitDate: "2027-05-15",
    };
    const result = computeStatus(cal, 100, pred, "log");

    expect(result.messages.length).toBeGreaterThanOrEqual(2);
    const predMsg = result.messages.find((m) => m.icon === "📈");
    expect(predMsg).toBeDefined();
    expect(predMsg!.cls).toBe("danger");
    expect(predMsg!.txt).toContain("Előrejelzési riasztás");
    expect(predMsg!.txt).toContain("2027.05.15.");
  });

  it("shows prediction warning when upper band reaches limit", () => {
    const cal = createMockCalendar();
    const pred: Prediction = {
      hasData: true,
      totalLogged: 100,
      expected: 200,
      upper85: 255,
      lower85: 150,
    };
    const result = computeStatus(cal, 100, pred, "log");

    const warnMsg = result.messages.find((m) => m.icon === "⚡");
    expect(warnMsg).toBeDefined();
    expect(warnMsg!.cls).toBe("warn");
    expect(warnMsg!.txt).toContain("Előrejelzési elővigyázatosság");
  });

  it("shows a recent-pace alert when only the recent prediction reaches the limit", () => {
    const cal = createMockCalendar();
    const pred: Prediction = {
      hasData: true,
      totalLogged: 100,
      expected: 200,
      upper85: 230,
      lower85: 170,
    };
    const recentPred: Prediction = {
      hasData: true,
      totalLogged: 100,
      expected: 260,
      estimateDate: "2027-04-30",
    };
    const result = computeStatus(cal, 100, pred, "log", recentPred);

    const predMsgs = result.messages.filter(
      (m) => m.icon === "📈" || m.icon === "⚡",
    );
    expect(predMsgs).toHaveLength(1);
    expect(predMsgs[0]!.cls).toBe("danger");
    expect(predMsgs[0]!.icon).toBe("📈");
    expect(predMsgs[0]!.txt).toContain("közeli ütem");
    expect(predMsgs[0]!.txt).toContain("260");
    expect(predMsgs[0]!.txt).toContain("2027.04.30.");
  });

  it("appends the recent-pace date to the full prediction alert instead of stacking", () => {
    const cal = createMockCalendar();
    const pred: Prediction = {
      hasData: true,
      totalLogged: 100,
      expected: 260,
      upper85: 280,
      lower85: 240,
      hitDate: "2027-05-15",
    };
    const recentPred: Prediction = {
      hasData: true,
      totalLogged: 100,
      expected: 270,
      estimateDate: "2027-04-30",
    };
    const result = computeStatus(cal, 100, pred, "log", recentPred);

    const predMsgs = result.messages.filter((m) => m.icon === "📈");
    expect(predMsgs).toHaveLength(1);
    expect(predMsgs[0]!.txt).toContain("Előrejelzési riasztás");
    expect(predMsgs[0]!.txt).toContain("2027.05.15.");
    expect(predMsgs[0]!.txt).toContain("2027.04.30.");
  });

  it("appends the recent-pace date to the upper-band warning when it also reaches the limit", () => {
    const cal = createMockCalendar();
    const pred: Prediction = {
      hasData: true,
      totalLogged: 100,
      expected: 200,
      upper85: 255,
      lower85: 150,
    };
    const recentPred: Prediction = {
      hasData: true,
      totalLogged: 100,
      expected: 260,
      estimateDate: "2027-04-30",
    };
    const result = computeStatus(cal, 100, pred, "log", recentPred);

    const warnMsg = result.messages.find((m) => m.icon === "⚡");
    expect(warnMsg).toBeDefined();
    expect(warnMsg!.txt).toContain("Előrejelzési elővigyázatosság");
    expect(warnMsg!.txt).toContain("2027.04.30.");
    expect(result.messages.filter((m) => m.icon === "📈")).toHaveLength(0);
  });

  it("does not show a recent-pace alert when it stays below the limit", () => {
    const cal = createMockCalendar();
    const pred: Prediction = {
      hasData: true,
      totalLogged: 100,
      expected: 200,
      upper85: 230,
      lower85: 170,
    };
    const recentPred: Prediction = {
      hasData: true,
      totalLogged: 100,
      expected: 240,
      estimateDate: null,
    };
    const result = computeStatus(cal, 100, pred, "log", recentPred);

    const predMsg = result.messages.find(
      (m) => m.icon === "📈" || m.icon === "⚡",
    );
    expect(predMsg).toBeUndefined();
  });

  it("does not show a recent-pace alert when the recent window has no data", () => {
    const cal = createMockCalendar();
    const pred: Prediction = {
      hasData: true,
      totalLogged: 100,
      expected: 200,
      upper85: 230,
      lower85: 170,
    };
    const recentPred: Prediction = { hasData: false, totalLogged: 100 };
    const result = computeStatus(cal, 100, pred, "log", recentPred);

    const predMsg = result.messages.find(
      (m) => m.icon === "📈" || m.icon === "⚡",
    );
    expect(predMsg).toBeUndefined();
  });

  it("does not show recent-pace alerts in summary tab", () => {
    const cal = createMockCalendar();
    const pred: Prediction = {
      hasData: true,
      totalLogged: 100,
      expected: 200,
      upper85: 230,
      lower85: 170,
    };
    const recentPred: Prediction = {
      hasData: true,
      totalLogged: 100,
      expected: 260,
      estimateDate: "2027-04-30",
    };
    const result = computeStatus(cal, 100, pred, "summary", recentPred);

    const predMsg = result.messages.find(
      (m) => m.icon === "📈" || m.icon === "⚡",
    );
    expect(predMsg).toBeUndefined();
  });

  it("does not show prediction messages in summary tab", () => {
    const cal = createMockCalendar();
    const pred: Prediction = {
      hasData: true,
      totalLogged: 100,
      expected: 260,
      upper85: 280,
      lower85: 240,
    };
    const result = computeStatus(cal, 100, pred, "summary");

    const predMsg = result.messages.find(
      (m) => m.icon === "📈" || m.icon === "⚡",
    );
    expect(predMsg).toBeUndefined();
  });

  it("uses correct mode text in KPI label", () => {
    const cal = createMockCalendar();
    const pred: Prediction = { hasData: false, totalLogged: 0 };

    const summaryResult = computeStatus(cal, 0, pred, "summary");
    expect(summaryResult.kpis[2]!.label).toContain("Egyszerű összesítő");

    const logResult = computeStatus(cal, 0, pred, "log");
    expect(logResult.kpis[2]!.label).toContain("Tételes napló");
  });
});

describe("computeDateChips", () => {
  it("returns today and yesterday as first two chips", () => {
    const cal = createMockCalendar();
    const chips = computeDateChips(cal);

    expect(chips.length).toBeGreaterThanOrEqual(2);
    expect(chips[0]!.iso).toBe("2026-12-11");
    expect(chips[0]!.lbl).toBe("Ma");
    expect(chips[1]!.iso).toBe("2026-12-10");
    expect(chips[1]!.lbl).toBe("Tegnap");
  });

  it("includes recent active days", () => {
    const cal = createMockCalendar({
      activeDays: [
        { utc: Date.UTC(2026, 11, 8), iso: "2026-12-08", weight: 1.0 },
        { utc: Date.UTC(2026, 11, 9), iso: "2026-12-09", weight: 1.0 },
        { utc: Date.UTC(2026, 11, 10), iso: "2026-12-10", weight: 1.0 },
        { utc: Date.UTC(2026, 11, 11), iso: "2026-12-11", weight: 1.0 },
      ],
    });
    const chips = computeDateChips(cal);

    expect(chips.length).toBeGreaterThanOrEqual(2);
    expect(chips.some((c) => c.iso === "2026-12-08")).toBe(true);
  });

  it("does not duplicate today or yesterday", () => {
    const cal = createMockCalendar({
      activeDays: [
        { utc: Date.UTC(2026, 11, 10), iso: "2026-12-10", weight: 1.0 },
        { utc: Date.UTC(2026, 11, 11), iso: "2026-12-11", weight: 1.0 },
      ],
    });
    const chips = computeDateChips(cal);

    const isoSet = new Set(chips.map((c) => c.iso));
    expect(isoSet.size).toBe(chips.length);
  });

  it("limits to 5 chips maximum", () => {
    const cal = createMockCalendar({
      activeDays: Array.from({ length: 10 }, (_, i) => ({
        utc: Date.UTC(2026, 11, 1 + i),
        iso: `2026-12-${String(i + 1).padStart(2, "0")}`,
        weight: 1.0,
      })),
    });
    const chips = computeDateChips(cal);

    expect(chips).toHaveLength(5);
  });

  it("only includes days up to today", () => {
    const cal = createMockCalendar({
      activeDays: [
        { utc: Date.UTC(2026, 11, 10), iso: "2026-12-10", weight: 1.0 },
        { utc: Date.UTC(2026, 11, 11), iso: "2026-12-11", weight: 1.0 },
        { utc: Date.UTC(2026, 11, 12), iso: "2026-12-12", weight: 1.0 },
      ],
    });
    const chips = computeDateChips(cal);

    expect(chips.some((c) => c.iso === "2026-12-12")).toBe(false);
  });
});

describe("sortedLogs", () => {
  it("sorts logs by date descending (newest first)", () => {
    const logs: LogItem[] = [
      { date: "2026-12-01", hours: 2 },
      { date: "2026-12-10", hours: 3 },
      { date: "2026-12-05", hours: 1 },
    ];
    const result = sortedLogs(logs);

    expect(result.sorted[0]!.date).toBe("2026-12-10");
    expect(result.sorted[1]!.date).toBe("2026-12-05");
    expect(result.sorted[2]!.date).toBe("2026-12-01");
  });

  it("calculates total sum correctly", () => {
    const logs: LogItem[] = [
      { date: "2026-12-01", hours: 2 },
      { date: "2026-12-02", hours: 3.5 },
      { date: "2026-12-03", hours: 1 },
    ];
    const result = sortedLogs(logs);

    expect(result.sum).toBe(6.5);
  });

  it("handles empty logs array", () => {
    const result = sortedLogs([]);

    expect(result.sorted).toHaveLength(0);
    expect(result.sum).toBe(0);
  });

  it("handles single log item", () => {
    const logs: LogItem[] = [{ date: "2026-12-01", hours: 4 }];
    const result = sortedLogs(logs);

    expect(result.sorted).toHaveLength(1);
    expect(result.sum).toBe(4);
  });

  it("does not mutate original array", () => {
    const logs: LogItem[] = [
      { date: "2026-12-01", hours: 2 },
      { date: "2026-12-10", hours: 3 },
    ];
    const originalOrder = [...logs];
    sortedLogs(logs);

    expect(logs).toEqual(originalOrder);
  });

  it("handles logs with same date", () => {
    const logs: LogItem[] = [
      { date: "2026-12-01", hours: 2 },
      { date: "2026-12-01", hours: 3 },
    ];
    const result = sortedLogs(logs);

    expect(result.sorted).toHaveLength(2);
    expect(result.sum).toBe(5);
  });
});
