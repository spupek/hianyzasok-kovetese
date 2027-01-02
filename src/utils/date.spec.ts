import { describe, it, expect, vi, afterEach } from "vitest";
import {
  parseISO,
  toISO,
  fmtDate,
  todayISO,
  daysBetweenInclusive,
  monthName,
  isWeekend,
} from "./date.js";
import { setLocale } from "../i18n/index.js";

describe("parseISO", () => {
  it("parses a valid ISO date to a UTC timestamp", () => {
    expect(parseISO("2026-09-01")).toBe(Date.UTC(2026, 8, 1));
  });

  it("returns NaN for invalid input", () => {
    expect(parseISO("")).toBeNaN();
    expect(parseISO("2026/09/01")).toBeNaN();
    expect(parseISO("not-a-date")).toBeNaN();
    expect(parseISO("26-09-01")).toBeNaN();
    expect(parseISO("2026-9-1")).toBeNaN();
    expect(parseISO("2026-09-01T00:00:00Z")).toBeNaN();
  });
});

describe("toISO", () => {
  it("formats a UTC timestamp as YYYY-MM-DD", () => {
    expect(toISO(Date.UTC(2026, 8, 1))).toBe("2026-09-01");
  });

  it("pads month and day with zeros", () => {
    expect(toISO(Date.UTC(2026, 0, 5))).toBe("2026-01-05");
  });

  it("round-trips with parseISO", () => {
    const iso = "2026-12-11";
    expect(toISO(parseISO(iso))).toBe(iso);
  });
});

describe("fmtDate", () => {
  it("formats a full Hungarian date string", () => {
    // 2026-09-01 is a Tuesday (K)
    expect(fmtDate("2026-09-01")).toBe("2026.09.01. (K)");
  });

  it("formats a short-year date string when shortYear is true", () => {
    expect(fmtDate("2026-09-01", true)).toBe("09.01. (K)");
  });

  it("returns the input unchanged for invalid dates", () => {
    expect(fmtDate("invalid")).toBe("invalid");
  });

  it("uses the correct day-of-week abbreviation", () => {
    // 2026-12-12 is a Saturday (Szo)
    expect(fmtDate("2026-12-12")).toBe("2026.12.12. (Szo)");
  });

  it("handles leap year dates", () => {
    expect(fmtDate("2028-02-29")).toBe("2028.02.29. (K)");
  });

  describe("with English locale", () => {
    afterEach(() => setLocale("hu"));

    it("uses English day-of-week abbreviations", () => {
      setLocale("en");
      // 2026-09-01 is a Tuesday
      expect(fmtDate("2026-09-01")).toBe("2026.09.01. (Tue)");
      expect(fmtDate("2026-09-01", true)).toBe("09.01. (Tue)");
      // 2026-12-12 is a Saturday
      expect(fmtDate("2026-12-12")).toBe("2026.12.12. (Sat)");
    });
  });
});

describe("todayISO", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns today's date in local time as YYYY-MM-DD", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 11, 10, 30)); // Dec 11, 2026 local
    expect(todayISO()).toBe("2026-12-11");
  });

  it("pads single-digit month and day", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 5)); // Jan 5, 2026 local
    expect(todayISO()).toBe("2026-01-05");
  });
});

describe("daysBetweenInclusive", () => {
  it("counts both endpoints", () => {
    const start = Date.UTC(2026, 8, 1);
    const end = Date.UTC(2026, 8, 1);
    expect(daysBetweenInclusive(start, end)).toBe(1);
  });

  it("counts a multi-day range inclusively", () => {
    const start = Date.UTC(2026, 8, 1);
    const end = Date.UTC(2026, 8, 10);
    expect(daysBetweenInclusive(start, end)).toBe(10);
  });

  it("handles a full week", () => {
    const start = Date.UTC(2026, 8, 1); // Tuesday
    const end = Date.UTC(2026, 8, 7); // Monday
    expect(daysBetweenInclusive(start, end)).toBe(7);
  });

  it("returns negative values when end is before start", () => {
    const start = Date.UTC(2026, 8, 10);
    const end = Date.UTC(2026, 8, 1);
    expect(daysBetweenInclusive(start, end)).toBe(-8);
  });
});

describe("monthName", () => {
  it("returns the Hungarian month name for a UTC timestamp", () => {
    expect(monthName(Date.UTC(2026, 0, 15))).toBe("Január");
    expect(monthName(Date.UTC(2026, 8, 1))).toBe("Szeptember");
    expect(monthName(Date.UTC(2026, 11, 25))).toBe("December");
  });

  it("returns the correct name for every month", () => {
    const expected = [
      "Január",
      "Február",
      "Március",
      "Április",
      "Május",
      "Június",
      "Július",
      "Augusztus",
      "Szeptember",
      "Október",
      "November",
      "December",
    ];
    for (let m = 0; m < 12; m++) {
      expect(monthName(Date.UTC(2026, m, 1))).toBe(expected[m]);
    }
  });

  it("returns English month names when the English locale is active", () => {
    setLocale("en");
    try {
      expect(monthName(Date.UTC(2026, 0, 15))).toBe("January");
      expect(monthName(Date.UTC(2026, 8, 1))).toBe("September");
      expect(monthName(Date.UTC(2026, 11, 25))).toBe("December");
    } finally {
      setLocale("hu");
    }
  });
});

describe("isWeekend", () => {
  it("returns true for Saturday and Sunday", () => {
    // 2026-12-12 is Saturday, 2026-12-13 is Sunday
    expect(isWeekend(Date.UTC(2026, 11, 12))).toBe(true);
    expect(isWeekend(Date.UTC(2026, 11, 13))).toBe(true);
  });

  it("returns false for weekdays", () => {
    // 2026-12-11 is Friday
    expect(isWeekend(Date.UTC(2026, 11, 11))).toBe(false);
    expect(isWeekend(Date.UTC(2026, 8, 1))).toBe(false); // Tuesday
  });

  it("handles year boundaries correctly", () => {
    // 2026-12-31 is Thursday
    expect(isWeekend(Date.UTC(2026, 11, 31))).toBe(false);
    // 2027-01-01 is Friday
    expect(isWeekend(Date.UTC(2027, 0, 1))).toBe(false);
    // 2027-01-02 is Saturday
    expect(isWeekend(Date.UTC(2027, 0, 2))).toBe(true);
  });
});
