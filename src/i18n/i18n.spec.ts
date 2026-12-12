import { describe, it, expect } from "vitest";
import { t, setLocale, getLocale, type MessageKey } from "./index.js";
import { HU } from "./hu.js";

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
  it("defaults to Hungarian", () => {
    expect(getLocale()).toBe("hu");
  });

  it("setLocale accepts hu", () => {
    setLocale("hu");
    expect(getLocale()).toBe("hu");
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
