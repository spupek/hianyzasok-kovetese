import { describe, it, expect, afterEach } from "vitest";
import {
  t,
  setLocale,
  getLocale,
  detectLocale,
  isLocale,
  LOCALES,
  type MessageKey,
} from "./index.js";
import { HU } from "./hu.js";
import { EN } from "./en.js";

describe("t()", () => {
  it("returns the Hungarian message for a key", () => {
    expect(t("btn.clear")).toBe("Adatok törlése");
  });

  it("interpolates named params", () => {
    expect(t("log.count", { n: 3 })).toBe("Rögzített napok (3)");
    expect(t("log.presetHours", { h: 6 })).toBe("+6 óra");
  });

  it("interpolates multiple params in one message", () => {
    const msg = t("gauge.missedNow", { missed: 40, limit: 250, pct: "16.0" });
    expect(msg).toBe("Jelenleg: 40 / 250 óra (16.0%)");
  });

  it("leaves unknown placeholders untouched", () => {
    expect(t("log.count", { wrong: 1 })).toBe("Rögzített napok ({n})");
  });

  it("replaces repeated placeholders", () => {
    const msg = t("status.msgAhead", {
      timePct: "50.0",
      limit: 250,
      missPct: "60.0",
      missed: 150,
      over: "25.0",
    });
    expect(msg).toContain("50.0%-a");
    expect(msg).toContain("60.0%");
  });
});

describe("locale", () => {
  afterEach(() => setLocale("hu"));

  it("defaults to Hungarian", () => {
    expect(getLocale()).toBe("hu");
  });

  it("setLocale accepts hu", () => {
    setLocale("hu");
    expect(getLocale()).toBe("hu");
  });

  it("setLocale switches translations to English", () => {
    setLocale("en");
    expect(getLocale()).toBe("en");
    expect(t("btn.clear")).toBe("Delete data");
    setLocale("hu");
    expect(t("btn.clear")).toBe("Adatok törlése");
  });
});

describe("detectLocale", () => {
  it("detects Hungarian from language tags", () => {
    expect(detectLocale("hu")).toBe("hu");
    expect(detectLocale("hu-HU")).toBe("hu");
  });

  it("detects English from language tags", () => {
    expect(detectLocale("en")).toBe("en");
    expect(detectLocale("en-US")).toBe("en");
    expect(detectLocale("en-GB")).toBe("en");
  });

  it("falls back to Hungarian for unsupported or missing tags", () => {
    expect(detectLocale("de")).toBe("hu");
    expect(detectLocale("fr-CA")).toBe("hu");
    expect(detectLocale("")).toBe("hu");
    expect(detectLocale(undefined)).toBe("hu");
  });
});

describe("isLocale", () => {
  it("accepts only the supported locale ids", () => {
    expect(isLocale("hu")).toBe(true);
    expect(isLocale("en")).toBe(true);
    expect(isLocale("de")).toBe(false);
    expect(isLocale(null)).toBe(false);
    expect(isLocale(42)).toBe(false);
  });
});

describe("EN dictionary", () => {
  it("has exactly the same keys as the HU dictionary", () => {
    expect(Object.keys(EN).sort()).toEqual(Object.keys(HU).sort());
  });

  it("has no empty messages", () => {
    for (const [key, msg] of Object.entries(EN)) {
      expect(msg.length, `empty message: ${key}`).toBeGreaterThan(0);
    }
  });

  it("uses the same placeholders as the HU messages", () => {
    const placeholders = (msg: string) =>
      (msg.match(/\{[a-zA-Z]+\}/g) ?? []).sort();
    for (const key of Object.keys(HU) as MessageKey[]) {
      expect(placeholders(EN[key]), `placeholders differ: ${key}`).toEqual(
        placeholders(HU[key]),
      );
    }
  });
});

describe("LOCALES", () => {
  it("lists hu and en with native labels", () => {
    expect(LOCALES.map((l) => l.id)).toEqual(["hu", "en"]);
    expect(LOCALES.every((l) => l.label.length > 0)).toBe(true);
  });

});

describe("HU dictionary", () => {
  it("has no empty messages", () => {
    for (const [key, msg] of Object.entries(HU)) {
      expect(msg.length, `empty message: ${key}`).toBeGreaterThan(0);
    }
  });

  it("has no leftover {param} typos (only known placeholders)", () => {
    // Sanity: every placeholder in every message is a simple {word} token.
    const placeholderRe = /\{[^}]*\}/g;
    for (const msg of Object.values(HU)) {
      for (const ph of msg.match(placeholderRe) ?? []) {
        expect(ph).toMatch(/^\{[a-zA-Z]+\}$/);
      }
    }
  });
});

// Compile-time check: MessageKey is derived from the dictionary.
const _key: MessageKey = "btn.print";
void _key;
