// Business logic: derived display values (status messages, date chips).
// Pure functions – no DOM, no global state.
import { LIMIT } from "../constants.js";
import { fmtHu, toISO } from "../utils/date.js";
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
): {
  headerSub: string;
  kpis: Array<{ label: string; value: string }>;
  messages: StatusMessage[];
} {
  const N = Math.max(1, cal.totalActive);
  const timePct = (cal.elapsed / N) * 100;
  const missPct = (missed / LIMIT) * 100;
  const allowedNow = (cal.elapsed / N) * LIMIT;

  const headerSub = `Tanítási év: ${fmtHu(cal.tISO)} – ${fmtHu(toISO(cal.eUTC))} | Aktív tanítási hetek (szünetek nélkül)`;

  const modeTxt =
    activeTab === "summary" ? "Egyszerű összesítő" : "Tételes napló";
  const kpis = [
    { label: "Mai dátum", value: fmtHu(cal.tISO) },
    {
      label: "Eltelt tanítási nap",
      value: `${cal.elapsed} / ${cal.totalActive} (${timePct.toFixed(1)}%)`,
    },
    {
      label: `Mulasztott órák (${modeTxt})`,
      value: `${missed} / ${LIMIT} óra (${missPct.toFixed(1)}%)`,
    },
    { label: "Időarányos határ ma", value: `${Math.floor(allowedNow)} óra` },
  ];

  const messages: StatusMessage[] = [];
  if (missed >= LIMIT) {
    messages.push({
      cls: "danger",
      icon: "⛔",
      txt: `<strong>Elérte vagy meghaladta a ${LIMIT} órás korlátot!</strong> Jelenlegi mulasztás: <strong>${missed} óra</strong>.`,
    });
  } else if (missed > 0 && missPct > timePct + 0.01) {
    const over = (missed - allowedNow).toFixed(1);
    messages.push({
      cls: "danger",
      icon: "⚠️",
      txt: `<strong>Figyelmeztetés – a mulasztási sáv megelőzte a tanítási idő sávját!</strong> A tanítási idő <strong>${timePct.toFixed(1)}%-a</strong> telt el, de a ${LIMIT} órás keretnek már <strong>${missPct.toFixed(1)}%-a (${missed} óra)</strong> elfogyott (${over} órával az időarányos szint felett).`,
    });
  } else {
    const margin = Math.max(0, Math.floor(allowedNow - missed));
    messages.push({
      cls: "ok",
      icon: "✅",
      txt: `<strong>Időarányos sávon belül:</strong> A hiányzások aránya (${missPct.toFixed(1)}%) nem előzi meg az eltelt tanítási időt (${timePct.toFixed(1)}%). Tartalék a mai időarányos szinthez képest: <strong>${margin} óra</strong>.`,
    });
  }

  if (activeTab === "log" && pred && pred.hasData) {
    if (pred.expected !== undefined && pred.expected >= LIMIT) {
      const hitStr = pred.hitDate
        ? ` Becsült elérés dátuma: <strong>${fmtHu(pred.hitDate)}</strong>.`
        : "";
      messages.push({
        cls: "danger",
        icon: "📈",
        txt: `<strong>Előrejelzési riasztás (${LIMIT}+ óra):</strong> A naplózott hiányzások alapján a tanév végéig várhatóan <strong>~${pred.expected} mulasztott óra</strong> (85%-os sáv: ${pred.lower85}–${pred.upper85} óra) gyűlik össze, így a ${LIMIT} órás limit elérhető!${hitStr}`,
      });
    } else if (pred.upper85 !== undefined && pred.upper85 >= LIMIT) {
      messages.push({
        cls: "warn",
        icon: "⚡",
        txt: `<strong>Előrejelzési elővigyázatosság:</strong> A várható év végi érték <strong>~${pred.expected} óra</strong>, de a felső kockázati sáv (<strong>${pred.upper85} óra</strong>) eléri a ${LIMIT} órát egy hosszabb betegséghullám esetén.`,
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
    { iso: cal.tISO, lbl: "Ma" },
    { iso: toISO(cal.tUTC - DAY_MS), lbl: "Tegnap" },
  ];
  const seen = new Set(chips.map((c) => c.iso));
  cal.activeDays
    .filter((d) => d.utc <= cal.tUTC)
    .slice(-4)
    .reverse()
    .forEach((d) => {
      if (!seen.has(d.iso) && chips.length < 5) {
        chips.push({ iso: d.iso, lbl: fmtHu(d.iso, true) });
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
