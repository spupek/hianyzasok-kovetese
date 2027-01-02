import { describe, it, expect, afterEach, vi } from "vitest";
import { LOCALE_STORAGE_KEY, STORAGE_KEY } from "../constants.js";
import { loadLocalePreference, saveLocalePreference } from "./state.js";

/** Minimal localStorage stub for tests. */
function stubLocalStorage(initial: Record<string, string> = {}) {
  const store = new Map(Object.entries(initial));
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  });
  return store;
}

describe("locale preference persistence", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns null when nothing is stored", () => {
    stubLocalStorage();
    expect(loadLocalePreference()).toBeNull();
  });

  it("round-trips a stored locale", () => {
    stubLocalStorage();
    saveLocalePreference("en");
    expect(loadLocalePreference()).toBe("en");
  });

  it("ignores invalid stored values", () => {
    stubLocalStorage({ [LOCALE_STORAGE_KEY]: "de" });
    expect(loadLocalePreference()).toBeNull();
  });

  it("stores the locale under its own key, separate from the app state", () => {
    const store = stubLocalStorage();
    saveLocalePreference("en");
    expect(store.get(LOCALE_STORAGE_KEY)).toBe("en");
    expect(store.has(STORAGE_KEY)).toBe(false);
  });

  it("returns null when localStorage access throws", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("denied");
      },
    });
    expect(loadLocalePreference()).toBeNull();
  });
});