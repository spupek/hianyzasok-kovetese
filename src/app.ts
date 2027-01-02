// Application wiring: event handlers, state mutations, and re-render orchestration.
// Business logic lives in src/domain/*, pure utilities in src/utils/*,
// and DOM rendering in src/ui/render.ts.

import { LIMIT } from "./constants.js";
import {
  detectLocale,
  getLocale,
  isLocale,
  setLocale,
  t,
  type MessageKey,
} from "./i18n/index.js";
import { todayISO } from "./utils/date.js";
import { byId, clamp, inputById } from "./utils/dom.js";
import { buildCalendar } from "./domain/calendar.js";
import { predict, predictRecent } from "./domain/prediction.js";
import {
  addLog,
  addVacation,
  changeLog,
  clearState,
  initialState,
  loadLocalePreference,
  loadState,
  removeLog,
  removeVacation,
  resetConfig,
  saveLocalePreference,
  saveState,
  totalLoggedHours,
  updateVacation,
} from "./domain/state.js";
import {
  applyImport,
  buildExport,
  parseImport,
  type ExportGroups,
  type ImportOptions,
  type ParseResult,
} from "./domain/transfer.js";
import type { AppState, LogItem, TabId } from "./domain/types.js";
import {
  closeDialog,
  renderBurnupChart,
  renderDateChips,
  renderExportDialog,
  renderGauge,
  renderImportDialog,
  renderLangMenu,
  renderLogs,
  renderStatus,
  renderSummaryInputs,
  renderTabs,
  renderVacations,
  renderVersion,
  showToast,
  type RenderCallbacks,
  type TransferDialogCallbacks,
} from "./ui/render.js";

let state: AppState = loadState();
let lastDeleted: LogItem | null = null;
let undoTimer: ReturnType<typeof setTimeout> | null = null;
let clearPending = false;
let clearTimer: ReturnType<typeof setTimeout> | null = null;
/** Parsed import file awaiting confirmation in the import dialog. */
let pendingImport: Extract<ParseResult, { ok: true }> | null = null;

/** Persist and re-render everything. */
function refresh(): void {
  saveState(state);

  renderTabs(state.activeTab);
  renderSummaryInputs(state.summaryHours);

  const cal = buildCalendar(state);
  const pred = predict(cal, state.logs);
  const logTotal = totalLoggedHours(state.logs);
  const shownMissed =
    state.activeTab === "summary" ? state.summaryHours : logTotal;

  // Recent-window prediction is shared by the gauge (missed-hours bar)
  // and the burn-up chart overlay.
  const recentPred = predictRecent(cal, state.logs);
  renderGauge(cal, shownMissed, pred, recentPred, state.activeTab);
  renderBurnupChart(cal, state.logs, pred, recentPred, state.activeTab);
  renderStatus(cal, shownMissed, pred, recentPred, state.activeTab);
  renderDateChips(cal, callbacks);
  renderLogs(state, cal, pred, lastDeleted, callbacks);
  renderVacations(state, callbacks);
}

const callbacks: RenderCallbacks = {
  onDateChipSelect: (iso) => {
    const inp = inputById("log-date");
    if (inp) inp.value = iso;
    renderDateChips(buildCalendar(state), callbacks);
  },
  onLogChange: (dateISO, delta) => {
    const removed = changeLog(state, dateISO, delta);
    if (removed) lastDeleted = removed;
    refresh();
  },
  onLogRemove: (dateISO) => {
    const removed = removeLog(state, dateISO);
    if (removed) {
      lastDeleted = removed;
      if (undoTimer) clearTimeout(undoTimer);
      undoTimer = setTimeout(() => {
        lastDeleted = null;
        refresh();
      }, 5000);
    }
    refresh();
  },
  onUndo: () => {
    if (lastDeleted) {
      addLog(state, lastDeleted.date, lastDeleted.hours);
      lastDeleted = null;
      if (undoTimer) clearTimeout(undoTimer);
      refresh();
    }
  },
  onVacationChange: (idx, field, value) => {
    updateVacation(state, idx, field, value);
    refresh();
  },
  onVacationRemove: (idx) => {
    removeVacation(state, idx);
    refresh();
  },
};

// ---- Export / import wiring ----

/** Trigger a browser download of the export file for the selected groups. */
function doExport(groups: ExportGroups): void {
  const file = buildExport(state, groups);
  const blob = new Blob([JSON.stringify(file, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `hianyzas-export-${todayISO()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  closeDialog();
}

/** Handle a selected import file: parse, validate, then show the dialog. */
function handleImportFile(file: File): void {
  const reader = new FileReader();
  reader.onload = () => {
    const result = parseImport(String(reader.result ?? ""));
    if (!result.ok) {
      pendingImport = null;
      showToast(t("transfer.toastError"), true);
      return;
    }
    pendingImport = result;
    renderImportDialog(
      {
        present: result.present,
        skipped: result.skipped,
        hasExistingData:
          state.logs.length > 0 ||
          state.vacations.length > 0 ||
          state.schoolStart !== initialState().schoolStart ||
          state.schoolEnd !== initialState().schoolEnd,
      },
      transferCallbacks,
    );
  };
  reader.readAsText(file);
}

/** Do the actual state mutation after the import dialog is confirmed. */
function doImport(opts: ImportOptions): void {
  if (!pendingImport) return;
  applyImport(state, pendingImport.data, opts);
  pendingImport = null;
  closeDialog();
  refresh();
  showToast(t("transfer.toastDone"));
}

const transferCallbacks: TransferDialogCallbacks = {
  onExport: (groups) => doExport(groups),
  onImportConfirm: (opts) => doImport(opts),
  onDialogClose: () => {
    pendingImport = null;
    closeDialog();
  },
};

// Apply i18n messages to static elements marked with data-i18n attributes.
// Optional data-i18n-params maps placeholder names to selector IDs whose
// textContent is used as the param value (e.g. the LIMIT display spans).
// Must run AFTER the LIMIT display values are populated.
function applyStaticI18n(): void {
  document.title = t("page.title");
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n") as MessageKey | null;
    if (!key) return;
    let params: Record<string, string | number> | undefined;
    const paramsAttr = el.getAttribute("data-i18n-params");
    if (paramsAttr) {
      try {
        const raw = JSON.parse(paramsAttr) as Record<string, string>;
        params = {};
        for (const [name, selector] of Object.entries(raw)) {
          const ref = document.querySelector(selector);
          params[name] = ref?.textContent ?? "";
        }
      } catch {
        // Ignore malformed params; fall back to the raw message.
      }
    }
    el.textContent = t(key, params);
  });
}

// Rebuild the +1..+8 hours preset buttons (labels depend on the locale).
function renderPresetHours(): void {
  const presetWrap = byId("preset-hours");
  if (!presetWrap) return;
  presetWrap.innerHTML = "";
  for (let h = 1; h <= 8; h++) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "hour-btn";
    b.textContent = t("log.presetHours", { h });
    (b as HTMLButtonElement).onclick = () => {
      const logDate = inputById("log-date");
      addLog(state, logDate?.value || todayISO(), h);
      refresh();
    };
    presetWrap.appendChild(b);
  }
}

/** Apply the active locale to the DOM chrome (picker label, <html lang>). */
function syncLocaleUi(): void {
  renderLangMenu(getLocale(), pickLocale);
  document.documentElement.lang = getLocale();
}

/** Switch the UI language, persist it and re-render everything. */
function pickLocale(chosen: string): void {
  if (!isLocale(chosen) || chosen === getLocale()) return;
  setLocale(chosen);
  saveLocalePreference(chosen);
  syncLocaleUi();
  applyStaticI18n();
  renderPresetHours();
  refresh();
}

/** Wire the language picker: open/close, outside click, Escape, picking. */
function initLangPicker(): void {
  const picker = byId("lang-picker");
  const btn = byId<HTMLButtonElement>("lang-btn");
  const menu = byId("lang-menu");
  if (!picker || !btn || !menu) return;

  const setOpen = (open: boolean): void => {
    picker.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", String(open));
    menu.hidden = !open;
  };

  btn.onclick = () => setOpen(btn.getAttribute("aria-expanded") !== "true");

  menu.addEventListener("click", (e) => {
    const item = (e.target as HTMLElement).closest(
      ".lang-item",
    ) as HTMLElement | null;
    const locale = item?.dataset.locale;
    if (!locale) return;
    setOpen(false);
    pickLocale(locale);
  });

  // Close when clicking outside or pressing Escape.
  document.addEventListener("click", (e) => {
    if (!picker.contains(e.target as Node)) setOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !menu.hidden) {
      setOpen(false);
      btn.focus();
    }
  });
}

/** Resolve the UI language: stored preference first, else browser detection. */
function initLocale(): void {
  const stored = loadLocalePreference();
  const locale = stored ?? detectLocale(navigator.language);
  setLocale(locale);
  // Persist the detected language so later visits keep it, even if the
  // browser language changes in the meantime.
  saveLocalePreference(locale);
  syncLocaleUi();
}

// Eseménykezelők inicializálása
function init(): void {
  // Populate LIMIT-derived display values in the HTML
  const limitStr = String(LIMIT);
  document
    .querySelectorAll("#limit-display, #limit-display-2, #limit-display-3")
    .forEach((el) => {
      el.textContent = limitStr;
    });
  document.querySelectorAll("[data-limit-bound]").forEach((el) => {
    (el as HTMLInputElement).max = limitStr;
  });

  initLocale();
  applyStaticI18n();

  initLangPicker();

  document.querySelectorAll(".tab-btn").forEach((b) => {
    (b as HTMLButtonElement).onclick = () => {
      const tab = b.getAttribute("data-tab") as TabId;
      if (tab) {
        state.activeTab = tab;
        refresh();
      }
    };
  });

  const sumInp = inputById("sum-input");
  const sumSld = inputById("sum-slider");
  if (sumInp) {
    sumInp.oninput = () => {
      state.summaryHours = clamp(
        Math.round(Number(sumInp.value) || 0),
        0,
        LIMIT,
      );
      refresh();
    };
  }
  if (sumSld) {
    sumSld.oninput = () => {
      state.summaryHours = clamp(Number(sumSld.value) || 0, 0, LIMIT);
      refresh();
    };
  }
  document.querySelectorAll(".step-btn").forEach((b) => {
    (b as HTMLButtonElement).onclick = () => {
      state.summaryHours = clamp(
        state.summaryHours + Number(b.getAttribute("data-delta")),
        0,
        LIMIT,
      );
      refresh();
    };
  });

  renderPresetHours();

  const logDate = inputById("log-date");
  if (logDate) {
    logDate.onchange = () => renderDateChips(buildCalendar(state), callbacks);
  }

  const btnAddCustom = byId("btn-add-custom");
  if (btnAddCustom) {
    btnAddCustom.onclick = () => {
      const customHours = inputById("custom-hours");
      const h = Number(customHours?.value) || 0;
      if (h > 0) {
        addLog(state, logDate?.value || todayISO(), h);
        refresh();
      }
    };
  }

  const cfgStart = inputById("cfg-start");
  const cfgEnd = inputById("cfg-end");
  if (cfgStart) {
    cfgStart.onchange = (e) => {
      const target = e.target as HTMLInputElement;
      if (target.value) {
        state.schoolStart = target.value;
        refresh();
      }
    };
  }
  if (cfgEnd) {
    cfgEnd.onchange = (e) => {
      const target = e.target as HTMLInputElement;
      if (target.value) {
        state.schoolEnd = target.value;
        refresh();
      }
    };
  }

  const btnAddVac = byId("btn-add-vac");
  if (btnAddVac) {
    btnAddVac.onclick = () => {
      addVacation(state, todayISO());
      refresh();
    };
  }

  const btnResetVac = byId("btn-reset-vac");
  if (btnResetVac) {
    btnResetVac.onclick = () => {
      resetConfig(state);
      refresh();
    };
  }

  const btnExport = byId("btn-export");
  if (btnExport) {
    btnExport.onclick = () => renderExportDialog(transferCallbacks);
  }
  const btnImport = byId("btn-import");
  const importFile = inputById("import-file");
  if (btnImport && importFile) {
    btnImport.onclick = () => importFile.click();
    importFile.onchange = () => {
      const f = importFile.files?.[0];
      if (f) handleImportFile(f);
      importFile.value = "";
    };
  }

  const clrBtn = byId("btn-clear-storage");
  if (clrBtn) {
    clrBtn.onclick = () => {
      if (!clearPending) {
        clearPending = true;
        clrBtn.textContent = t("btn.clearConfirm");
        clrBtn.className = "btn-danger-full";
        if (clearTimer) clearTimeout(clearTimer);
        clearTimer = setTimeout(() => {
          clearPending = false;
          clrBtn.textContent = t("btn.clear");
          clrBtn.className = "btn-danger-out";
        }, 4000);
        return;
      }
      clearPending = false;
      if (clearTimer) clearTimeout(clearTimer);
      clrBtn.textContent = t("btn.clear");
      clrBtn.className = "btn-danger-out";
      clearState();
      lastDeleted = null;
      state = initialState();
      const logDateEl = inputById("log-date");
      if (logDateEl) logDateEl.value = todayISO();
      refresh();
    };
  }

  const logDateEl = inputById("log-date");
  if (logDateEl) logDateEl.value = todayISO();
  renderVersion();
  refresh();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
