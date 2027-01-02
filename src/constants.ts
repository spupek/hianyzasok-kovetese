// Constants extracted from app.ts

export const STORAGE_KEY = "hianyzas_koveto_interactive_v1";
/** Separate key for the UI language; deliberately outside AppState/export. */
export const LOCALE_STORAGE_KEY = "hianyzas_koveto_lang";
export const DAY_MS = 86400000;
export const LIMIT = 250;

export const MONTHS_HU = [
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

export const DAYS_HU = ["V", "H", "K", "Sze", "Cs", "P", "Szo"];

export const MONTHS_EN = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

// Index 0 = Sunday, same order as Date#getUTCDay().
export const DAYS_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Légúti megbetegedések tanéven belüli szezonális súlyai (átlag ≈ 1.0)
export const SEASON_W: Record<number, number> = {
  8: 0.85,
  9: 0.95,
  10: 1.15,
  11: 1.25,
  0: 1.3,
  1: 1.25,
  2: 1.05,
  3: 0.8,
  4: 0.7,
  5: 0.65,
  6: 0.65,
  7: 0.75,
};
