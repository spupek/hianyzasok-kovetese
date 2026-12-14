import { describe, it, expect } from "vitest";
import {
  computeBurnupPoints,
  computeBurnupEstimate,
  burnupGradientColor,
  burnupTooltipText,
} from "./burnup.js";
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
    months: [],
    collapsed: [],
    tISO: "2026-12-11",
    tUTC,
    elapsed: 70,
    ...overrides,
  };
}

describe("computeBurnupPoints", () => {
  it("returns empty array for empty logs", () => {
    const cal = createMockCalendar();
    expect(computeBurnupPoints(cal, [])).toEqual([]);
  });

  it("returns one point with correct values for a single log", () => {
    const cal = createMockCalendar();
    const points = computeBurnupPoints(cal, [
      { date: "2026-09-15", hours: 10 },
    ]);

    expect(points).toHaveLength(1);
    expect(points[0]!.iso).toBe("2026-09-15");
    expect(points[0]!.cumulative).toBe(10);
    expect(points[0]!.clamped).toBe(10);
    expect(points[0]!.ratio).toBeCloseTo(10 / LIMIT);
  });

  it("sorts points by date and accumulates hours", () => {
    const cal = createMockCalendar();
    const points = computeBurnupPoints(cal, [
      { date: "2026-09-20", hours: 3 },
      { date: "2026-09-15", hours: 5 },
    ]);

    expect(points).toHaveLength(2);
    expect(points[0]!.iso).toBe("2026-09-15");
    expect(points[0]!.cumulative).toBe(5);
    expect(points[1]!.iso).toBe("2026-09-20");
    expect(points[1]!.cumulative).toBe(8);
  });

  it("merges logs with the same date", () => {
    const cal = createMockCalendar();
    const points = computeBurnupPoints(cal, [
      { date: "2026-09-15", hours: 2 },
      { date: "2026-09-15", hours: 3 },
    ]);

    expect(points).toHaveLength(1);
    expect(points[0]!.cumulative).toBe(5);
  });

  it("clamps values above the limit", () => {
    const cal = createMockCalendar();
    const points = computeBurnupPoints(cal, [
      { date: "2026-09-15", hours: 200 },
      { date: "2026-09-20", hours: 100 },
    ]);

    expect(points[0]!.cumulative).toBe(200);
    expect(points[0]!.clamped).toBe(200);
    expect(points[1]!.cumulative).toBe(300);
    expect(points[1]!.clamped).toBe(LIMIT);
    expect(points[1]!.ratio).toBe(1);
  });

  it("does not mutate the input logs", () => {
    const cal = createMockCalendar();
    const logs: LogItem[] = [
      { date: "2026-09-15", hours: 5 },
      { date: "2026-09-20", hours: 3 },
    ];
    const original = JSON.parse(JSON.stringify(logs));
    computeBurnupPoints(cal, logs);
    expect(logs).toEqual(original);
  });
});

describe("burnupTooltipText", () => {
  it("formats date, hours and percent", () => {
    const text = burnupTooltipText("2026-09-15", 10, 10 / LIMIT);
    expect(text).toContain("2026.09.15");
    expect(text).toContain("10");
    expect(text).toContain(`${Math.round((10 / LIMIT) * 100)}%`);
  });

  it("rounds the percent to an integer", () => {
    const text = burnupTooltipText("2026-09-15", 3, 3 / LIMIT);
    expect(text).toContain(`${Math.round((3 / LIMIT) * 100)}%`);
  });

  it("shows 100% at the limit", () => {
    const text = burnupTooltipText("2026-09-15", LIMIT, 1);
    expect(text).toContain("100%");
  });

  it("keeps one decimal for fractional hours", () => {
    const text = burnupTooltipText("2026-09-15", 2.5, 2.5 / LIMIT);
    expect(text).toContain("2.5");
  });
});

describe("burnupGradientColor", () => {
  it("returns green at 0 hours", () => {
    expect(burnupGradientColor(0)).toBe("#10b981");
  });

  it("returns amber at half the limit", () => {
    expect(burnupGradientColor(LIMIT / 2)).toBe("#f59e0b");
  });

  it("returns red at the limit", () => {
    expect(burnupGradientColor(LIMIT)).toBe("#ef4444");
  });

  it("returns red above the limit", () => {
    expect(burnupGradientColor(LIMIT + 100)).toBe("#ef4444");
  });

  it("returns a red-tinted color for high usage (200h)", () => {
    const color = burnupGradientColor(200);
    const r = parseInt(color.slice(1, 3), 16);
    const g = parseInt(color.slice(3, 5), 16);
    expect(r).toBeGreaterThan(g);
  });

  it("returns a green-tinted color for low usage (10h)", () => {
    const color = burnupGradientColor(10);
    const g = parseInt(color.slice(3, 5), 16);
    const r = parseInt(color.slice(1, 3), 16);
    expect(g).toBeGreaterThan(r);
  });

  it("clamps negative input to green", () => {
    expect(burnupGradientColor(-5)).toBe("#10b981");
  });
});

describe("computeBurnupEstimate", () => {
  it("returns null when prediction has no data", () => {
    const cal = createMockCalendar();
    const pred: Prediction = { hasData: false, totalLogged: 0 };
    expect(computeBurnupEstimate(cal, pred)).toBeNull();
  });

  it("returns null when estimateDate is missing", () => {
    const cal = createMockCalendar();
    const pred: Prediction = {
      hasData: true,
      totalLogged: 50,
      expected: 100,
    };
    expect(computeBurnupEstimate(cal, pred)).toBeNull();
  });

  it("returns null when expected hours is missing", () => {
    const cal = createMockCalendar();
    const pred: Prediction = {
      hasData: true,
      totalLogged: 50,
      estimateDate: "2027-05-15",
    };
    expect(computeBurnupEstimate(cal, pred)).toBeNull();
  });

  it("returns estimate point with correct values", () => {
    const cal = createMockCalendar();
    const pred: Prediction = {
      hasData: true,
      totalLogged: 50,
      expected: 100,
      estimateDate: "2027-05-15",
    };
    const result = computeBurnupEstimate(cal, pred);

    expect(result).not.toBeNull();
    expect(result!.iso).toBe("2027-05-15");
    expect(result!.hours).toBe(100);
    expect(result!.clamped).toBe(100);
    expect(result!.ratio).toBeCloseTo(100 / LIMIT);
  });

  it("clamps hours above LIMIT", () => {
    const cal = createMockCalendar();
    const pred: Prediction = {
      hasData: true,
      totalLogged: 200,
      expected: 300,
      estimateDate: "2027-05-15",
    };
    const result = computeBurnupEstimate(cal, pred);

    expect(result).not.toBeNull();
    expect(result!.hours).toBe(300);
    expect(result!.clamped).toBe(LIMIT);
    expect(result!.ratio).toBe(1);
  });

  it("returns null for invalid date", () => {
    const cal = createMockCalendar();
    const pred: Prediction = {
      hasData: true,
      totalLogged: 50,
      expected: 100,
      estimateDate: "invalid-date",
    };
    expect(computeBurnupEstimate(cal, pred)).toBeNull();
  });
});
