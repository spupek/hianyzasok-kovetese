// Application wiring: event handlers, state mutations, and re-render orchestration.
// Business logic lives in src/domain/*, pure utilities in src/utils/*,
// and DOM rendering in src/ui/render.ts.

import { LIMIT } from "./constants.js";
import { t, type MessageKey } from "./i18n/index.js";
import { todayISO } from "./utils/date.js";
import { byId, clamp, inputById } from "./utils/dom.js";
import { buildCalendar } from "./domain/calendar.js";
import { predict } from "./domain/prediction.js";
import {
  addLog,
  addVacation,
  changeLog,
  clearState,
  initialState,
  loadState,
  removeLog,
  removeVacation,
  resetConfig,
  saveState,
  totalLoggedHours,
  updateVacation,
} from "./domain/state.js";
import type { AppState, LogItem, TabId } from "./domain/types.js";
import {
  renderBurnupChart,
  renderDateChips,
  renderGauge,
  renderLogs,
  renderStatus,
  renderSummaryInputs,
  renderTabs,
  renderVacations,
  renderVersion,
  type RenderCallbacks,
} from "./ui/render.js";

let state: AppState = loadState();
let lastDeleted: LogItem | null = null;
let undoTimer: ReturnType<typeof setTimeout> | null = null;
let clearPending = false;
let clearTimer: ReturnType<typeof setTimeout> | null = null;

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

  renderGauge(cal, shownMissed, pred, state.activeTab);
  renderBurnupChart(cal, state.logs, pred, state.activeTab);
  renderStatus(cal, shownMissed, pred, state.activeTab);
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

  applyStaticI18n();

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

  const presetWrap = byId("preset-hours");
  if (presetWrap) {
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
