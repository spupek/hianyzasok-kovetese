import { describe, it, expect } from "vitest";
import { predictRecent } from "./prediction.js";
import { LIMIT, DAY_MS } from "../constants.js";
import type { Calendar, LogItem } from "./types.js";

// Helper to create a minimal Calendar object for testing
function createMockCalendar(overrides: Partial<Calendar> = {}): Calendar {
  const sUTC = Date.UTC(2026, 8, 1); // Sep 1, 2026
  const eUTC = Date.UTC(2027, 5, 18); // Jun 18, 2027
  const tUTC = Date.UTC(2026, 11, 11); // Dec 11, 2026

  // Build 180 active days from Sep 1 to ~Jun 18
  const activeDays = [];
  let utc = sUTC;
  for (let i = 0; i < 180; i++) {
    const d = new Date(utc);
    const iso = d.toISOString().slice(0, 10);
    activeDays.push({ utc, iso, weight: 1.0 });
    utc += DAY_MS;
    // Skip weekends
    const dow = new Date(utc).getUTCDay();
    if (dow === 6) utc += 2 * DAY_MS;
    else if (dow === 0) utc += DAY_MS;
  }

  // Find the index of the day closest to Dec 11 (today)
  let elapsed = 0;
  for (let i = 0; i < activeDays.length; i++) {
    if (activeDays[i]!.utc <= tUTC) elapsed = i + 1;
    else break;
  }

  return {
    sUTC,
    eUTC,
    totalActive: 180,
    activeDays,
    activeSet: new Set(activeDays.map((d) => d.iso)),
    weekStarts: [0, 5],
    months: [],
    collapsed: [],
    tISO: "2026-12-11",
    tUTC,
    elapsed,
    ...overrides,
  };
}

describe("predictRecent", () => {
  it("returns hasData: false for empty logs", () => {
    const cal = createMockCalendar();
    const result = predictRecent(cal, []);
    expect(result.hasData).toBe(false);
  });

  it("returns hasData: false when recent window has no data", () => {
    const cal = createMockCalendar();
    // Only log in September (outside the recent 25-day window ending Dec 11)
    const logs: LogItem[] = [{ date: "2026-09-15", hours: 100 }];
    const result = predictRecent(cal, logs);
    expect(result.hasData).toBe(false);
  });

  it("uses only recent data for extrapolation", () => {
    const cal = createMockCalendar();
    // 100h in September (old), 2h in December (recent)
    const logs: LogItem[] = [
      { date: "2026-09-15", hours: 100 },
      { date: "2026-12-10", hours: 2 },
    ];
    const result = predictRecent(cal, logs);
    expect(result.hasData).toBe(true);
    // The expected should be based on the recent 2h rate, not the 100h
    // With 2h in ~25 days, dailyRate is small, so expected should be modest
    expect(result.expected).toBeLessThan(150);
  });

  it("reflects an accelerating trend", () => {
    const cal = createMockCalendar();
    // 1h+1h in September/October (old), 8h+8h in December (recent)
    const logs: LogItem[] = [
      { date: "2026-09-15", hours: 1 },
      { date: "2026-10-15", hours: 1 },
      { date: "2026-12-01", hours: 8 },
      { date: "2026-12-08", hours: 8 },
    ];
    const result = predictRecent(cal, logs);
    expect(result.hasData).toBe(true);
    // With 16h in the recent window, the rate is high
    expect(result.expected).toBeGreaterThan(50);
  });

  it("clamps expected to LIMIT and finds estimateDate", () => {
    const cal = createMockCalendar();
    // 240h + 20h = 260h total, which exceeds LIMIT
    const logs: LogItem[] = [
      { date: "2026-12-01", hours: 240 },
      { date: "2026-12-10", hours: 20 },
    ];
    const result = predictRecent(cal, logs);
    expect(result.hasData).toBe(true);
    expect(result.expected).toBeGreaterThanOrEqual(LIMIT);
    expect(result.estimateDate).toBeTruthy();
  });

  it("returns estimateDate as last active day when expected < LIMIT", () => {
    const cal = createMockCalendar();
    const logs: LogItem[] = [{ date: "2026-12-10", hours: 5 }];
    const result = predictRecent(cal, logs);
    expect(result.hasData).toBe(true);
    expect(result.expected).toBeLessThan(LIMIT);
    // estimateDate should be the last active day
    expect(result.estimateDate).toBe(cal.activeDays[cal.totalActive - 1]?.iso);
  });

  it("does not mutate the input logs", () => {
    const cal = createMockCalendar();
    const logs: LogItem[] = [
      { date: "2026-09-15", hours: 5 },
      { date: "2026-12-10", hours: 3 },
    ];
    const original = JSON.parse(JSON.stringify(logs));
    predictRecent(cal, logs);
    expect(logs).toEqual(original);
  });
});
