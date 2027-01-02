// Business logic: derived display values (status messages, date chips).
// Pure functions – no DOM, no global state.
import { LIMIT } from "../constants.js";
import { t } from "../i18n/index.js";
import { fmtDate, toISO } from "../utils/date.js";
import { DAY_MS } from "../constants.js";
import type { Calendar, LogItem, Prediction, TabId } from "./types.js";

export interface StatusMessage {
  cls: "ok" | "warn" | "danger";
  icon: string;
  txt: string;
}

/** Compute the header/KPI/alert status for the current situation. */
export function computeStatus(
  cal: Calendar,
  missed: number,
  pred: Prediction,
  activeTab: TabId,
  recentPred?: Prediction,
): {
  headerSub: string;
  kpis: Array<{ label: string; value: string }>;
  messages: StatusMessage[];
} {
  const N = Math.max(1, cal.totalActive);
  const timePct = (cal.elapsed / N) * 100;
  const missPct = (missed / LIMIT) * 100;
  const allowedNow = (cal.elapsed / N) * LIMIT;

  const headerSub = t("status.headerSub", {
    start: fmtDate(cal.tISO),
    end: fmtDate(toISO(cal.eUTC)),
  });

  const modeTxt =
    activeTab === "summary" ? t("status.modeSummary") : t("status.modeLog");
  const kpis = [
    { label: t("status.kpiToday"), value: fmtDate(cal.tISO) },
    {
      label: t("status.kpiElapsed"),
      value: `${cal.elapsed} / ${cal.totalActive} (${timePct.toFixed(1)}%)`,
    },
    {
      label: t("status.kpiMissed", { mode: modeTxt }),
      value: `${missed} / ${LIMIT} óra (${missPct.toFixed(1)}%)`,
    },
    {
      label: t("status.kpiAllowed"),
      value: t("status.kpiAllowedValue", { hours: Math.floor(allowedNow) }),
    },
  ];

  const messages: StatusMessage[] = [];
  if (missed >= LIMIT) {
    messages.push({
      cls: "danger",
      icon: "⛔",
      txt: t("status.msgLimitExceeded", { limit: LIMIT, missed }),
    });
  } else if (missed > 0 && missPct > timePct + 0.01) {
    const over = (missed - allowedNow).toFixed(1);
    messages.push({
      cls: "danger",
      icon: "⚠️",
      txt: t("status.msgAhead", {
        timePct: timePct.toFixed(1),
        limit: LIMIT,
        missPct: missPct.toFixed(1),
        missed,
        over,
      }),
    });
  } else {
    const margin = Math.max(0, Math.floor(allowedNow - missed));
    messages.push({
      cls: "ok",
      icon: "✅",
      txt: t("status.msgOk", {
        missPct: missPct.toFixed(1),
        timePct: timePct.toFixed(1),
        margin,
      }),
    });
  }

  if (activeTab === "log" && pred && pred.hasData) {
    // Recent-pace forecast (last 25 active days) reaching the limit gets its
    // own alert; when the blended prediction already alerts, its date line is
    // appended instead of stacking a second alert.
    const recentHit =
      !!recentPred &&
      recentPred.hasData &&
      recentPred.expected !== undefined &&
      recentPred.expected >= LIMIT;
    const recentDateStr =
      recentHit && recentPred?.estimateDate
        ? t("status.msgPredRecentDate", {
            date: fmtDate(recentPred.estimateDate),
          })
        : "";

    if (pred.expected !== undefined && pred.expected >= LIMIT) {
      const hitStr = pred.hitDate
        ? t("status.msgPredHitDate", { date: fmtDate(pred.hitDate) })
        : "";
      messages.push({
        cls: "danger",
        icon: "📈",
        txt:
          t("status.msgPredHit", {
            limit: LIMIT,
            expected: pred.expected ?? 0,
            lower: pred.lower85 ?? 0,
            upper: pred.upper85 ?? 0,
          }) + hitStr + recentDateStr,
      });
    } else if (pred.upper85 !== undefined && pred.upper85 >= LIMIT) {
      messages.push({
        cls: "warn",
        icon: "⚡",
        txt:
          t("status.msgPredWarn", {
            expected: pred.expected ?? 0,
            upper: pred.upper85 ?? 0,
            limit: LIMIT,
          }) + recentDateStr,
      });
    } else if (recentHit) {
      messages.push({
        cls: "danger",
        icon: "📈",
        txt:
          t("status.msgPredRecentHit", {
            limit: LIMIT,
            expected: recentPred?.expected ?? 0,
          }) + recentDateStr,
      });
    }
  }

  return { headerSub, kpis, messages };
}

export interface DateChip {
  iso: string;
  lbl: string;
}

/** Build the quick-pick date chips (today, yesterday, recent active days). */
export function computeDateChips(cal: Calendar): DateChip[] {
  const chips: DateChip[] = [
    { iso: cal.tISO, lbl: t("chip.today") },
    { iso: toISO(cal.tUTC - DAY_MS), lbl: t("chip.yesterday") },
  ];
  const seen = new Set(chips.map((c) => c.iso));
  cal.activeDays
    .filter((d) => d.utc <= cal.tUTC)
    .slice(-4)
    .reverse()
    .forEach((d) => {
      if (!seen.has(d.iso) && chips.length < 5) {
        chips.push({ iso: d.iso, lbl: fmtDate(d.iso, true) });
        seen.add(d.iso);
      }
    });
  return chips;
}

/** Sort logs newest-first and compute the total. */
export function sortedLogs(logs: LogItem[]): {
  sorted: LogItem[];
  sum: number;
} {
  const sorted = [...logs].sort((a, b) => b.date.localeCompare(a.date));
  const sum = sorted.reduce((s, x) => s + Number(x.hours), 0);
  return { sorted, sum };
}
