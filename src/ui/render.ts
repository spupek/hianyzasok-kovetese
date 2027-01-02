// Rendering layer: turns domain data into DOM/SVG. No business logic here.
import { LIMIT } from "../constants.js";
import { LOCALES, t, type Locale } from "../i18n/index.js";
import { fmtDate, parseISO } from "../utils/date.js";
import { byId, clamp, inputById, makeButton, svgEl } from "../utils/dom.js";
import { APP_VERSION, formatVersion } from "../version.js";
import {
  computeDateChips,
  computeStatus,
  sortedLogs,
  type StatusMessage,
} from "../domain/logic.js";
import {
  burnupGradientColor,
  burnupTooltipText,
  computeBurnupPoints,
  computeBurnupEstimate,
} from "../domain/burnup.js";
import type {
  AppState,
  Calendar,
  LogItem,
  Prediction,
  Vacation,
} from "../domain/types.js";

export interface RenderCallbacks {
  onDateChipSelect: (iso: string) => void;
  onLogChange: (dateISO: string, delta: number) => void;
  onLogRemove: (dateISO: string) => void;
  onUndo: () => void;
  onVacationChange: (
    idx: number,
    field: "name" | "start" | "end",
    value: string,
  ) => void;
  onVacationRemove: (idx: number) => void;
}

/** Render the main gauge SVG (time bar + missed-hours bar). */
export function renderGauge(
  cal: Calendar,
  missed: number,
  pred: Prediction,
  recentPred: Prediction,
  activeTab: AppState["activeTab"],
): void {
  const box = byId("gauge-container");
  if (!box) return;
  box.innerHTML = "";

  const W = 1060,
    H = 440,
    X0 = 32,
    X1 = 1028,
    BW = X1 - X0;
  const TY = 72,
    TH = 76,
    MY = 280,
    MH = 76;
  const N = Math.max(1, cal.totalActive);
  const timeRatio = clamp(cal.elapsed / N, 0, 1);
  const missRatio = clamp(missed / LIMIT, 0, 1);
  const isAhead = missed > 0 && missRatio > timeRatio + 0.0001;

  const actX = (i: number) => X0 + (i / N) * BW;
  const hrX = (h: number) => X0 + (clamp(h, 0, LIMIT) / LIMIT) * BW;

  const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, class: "gauge-svg" });

  // Előrejelzés sraffozás mintázata
  const defs = svgEl("defs");
  const pat = svgEl("pattern", {
    id: "pHatch",
    width: "8",
    height: "8",
    patternUnits: "userSpaceOnUse",
    patternTransform: "rotate(45)",
  });
  const warnProj =
    pred && pred.expected !== undefined && pred.expected >= LIMIT;
  pat.appendChild(
    svgEl("rect", {
      width: "8",
      height: "8",
      fill: warnProj ? "#fef3c7" : "#f1f5f9",
    }),
  );
  pat.appendChild(
    svgEl("line", {
      x1: "0",
      y1: "0",
      x2: "0",
      y2: "8",
      stroke: warnProj ? "#f59e0b" : "#94a3b8",
      "stroke-width": "2.2",
    }),
  );
  defs.appendChild(pat);
  svg.appendChild(defs);

  // 1. FELSŐ SÁV: ELTELT TANÍTÁSI IDŐ
  svg.appendChild(
    svgEl(
      "text",
      {
        x: X0,
        y: 20,
        "font-size": "13",
        "font-weight": "700",
        fill: "#0f172a",
      },
      t("gauge.title"),
    ),
  );
  svg.appendChild(
    svgEl(
      "text",
      {
        x: X1,
        y: 20,
        "font-size": "11.5",
        "text-anchor": "end",
        fill: "#64748b",
      },
      t("gauge.weeks", {
        n: Math.max(0, cal.weekStarts.length - 1),
        days: cal.totalActive,
      }),
    ),
  );

  svg.appendChild(
    svgEl("rect", { x: X0, y: TY, width: BW, height: TH, fill: "#f8fafc" }),
  );

  const todayX = actX(cal.elapsed);
  if (cal.elapsed > 0) {
    svg.appendChild(
      svgEl("rect", {
        x: X0,
        y: TY,
        width: (todayX - X0).toFixed(2),
        height: TH,
        fill: "#93c5fd",
      }),
    );
  }

  // Tanítási hetek skálája
  for (let w = 0; w < cal.weekStarts.length - 1; w++) {
    const sx = actX(cal.weekStarts[w]!),
      ex = actX(cal.weekStarts[w + 1]!);
    if (w > 0) {
      svg.appendChild(
        svgEl("line", {
          x1: sx.toFixed(2),
          y1: TY,
          x2: sx.toFixed(2),
          y2: TY + TH,
          stroke:
            cal.weekStarts[w]! < cal.elapsed
              ? "rgba(30,58,138,0.16)"
              : "#e2e8f0",
          "stroke-width": "0.7",
        }),
      );
      svg.appendChild(
        svgEl("line", {
          x1: sx.toFixed(2),
          y1: TY + TH,
          x2: sx.toFixed(2),
          y2: TY + TH + 7,
          stroke: "#64748b",
          "stroke-width": "0.75",
        }),
      );
    }
    if (ex - sx >= 11) {
      svg.appendChild(
        svgEl(
          "text",
          {
            x: ((sx + ex) / 2).toFixed(2),
            y: TY + TH + 19,
            "font-size": "8.5",
            "text-anchor": "middle",
            fill: "#475569",
          },
          String(w + 1),
        ),
      );
    }
  }
  svg.appendChild(
    svgEl(
      "text",
      { x: X1 + 4, y: TY + TH + 19, "font-size": "8.5", fill: "#64748b" },
      t("gauge.weekUnit"),
    ),
  );

  // Kihagyott szünetek jelölése
  cal.collapsed.forEach((c) => {
    const bx = actX(c.pos).toFixed(2);
    svg.appendChild(
      svgEl("line", {
        x1: bx,
        y1: TY + TH + 8,
        x2: bx,
        y2: TY + TH + 25,
        stroke: "#94a3b8",
        "stroke-width": "1",
        "stroke-dasharray": "2,2",
      }),
    );
    svg.appendChild(
      svgEl(
        "text",
        {
          x: bx,
          y: TY + TH + 36,
          "font-size": "9",
          "font-style": "italic",
          "text-anchor": "middle",
          fill: "#64748b",
        },
        "▲ " + c.name,
      ),
    );
  });

  // Hónapok skálája
  cal.months.forEach((m, idx) => {
    const mx0 = actX(m.startAct),
      mx1 = actX(m.endAct);
    svg.appendChild(
      svgEl("line", {
        x1: mx0.toFixed(2),
        y1: TY - 24,
        x2: mx0.toFixed(2),
        y2: TY + TH,
        stroke: idx === 0 ? "#0f172a" : "#64748b",
        "stroke-width": idx === 0 ? "1.2" : "1.0",
      }),
    );
    if (mx1 - mx0 >= 32) {
      svg.appendChild(
        svgEl(
          "text",
          {
            x: ((mx0 + mx1) / 2).toFixed(2),
            y: TY - 8,
            "font-size": "11.5",
            "font-weight": "600",
            "text-anchor": "middle",
            fill: "#0f172a",
          },
          m.name,
        ),
      );
    }
  });
  svg.appendChild(
    svgEl("line", {
      x1: X1,
      y1: TY - 24,
      x2: X1,
      y2: TY,
      stroke: "#0f172a",
      "stroke-width": "1.2",
    }),
  );
  svg.appendChild(
    svgEl("rect", {
      x: X0,
      y: TY,
      width: BW,
      height: TH,
      fill: "none",
      stroke: "#0f172a",
      "stroke-width": "1.8",
    }),
  );

  // Mai nap vezetővonala a két sáv között
  svg.appendChild(
    svgEl("line", {
      x1: todayX.toFixed(2),
      y1: TY,
      x2: todayX.toFixed(2),
      y2: MY + MH,
      stroke: "#1d4ed8",
      "stroke-width": "1.5",
      "stroke-dasharray": "4,3",
    }),
  );
  const propToday = Math.round(timeRatio * LIMIT);
  const bX = clamp(todayX, X0 + 76, X1 - 76);
  svg.appendChild(
    svgEl("rect", {
      x: (bX - 75).toFixed(2),
      y: 202,
      width: "150",
      height: "22",
      rx: "5",
      fill: "#dbeafe",
      stroke: "#3b82f6",
      "stroke-width": "1",
    }),
  );
  svg.appendChild(
    svgEl(
      "text",
      {
        x: bX.toFixed(2),
        y: 217,
        "font-size": "10.5",
        "font-weight": "700",
        "text-anchor": "middle",
        fill: "#1e40af",
      },
      t("gauge.today", {
        pct: (timeRatio * 100).toFixed(1),
        hours: propToday,
      }),
    ),
  );

  // 2. ALSÓ SÁV: MULASZTOTT TANÓRÁK
  svg.appendChild(
    svgEl(
      "text",
      {
        x: X0,
        y: MY - 15,
        "font-size": "13",
        "font-weight": "700",
        fill: "#0f172a",
      },
      t("gauge.missedTitle"),
    ),
  );
  svg.appendChild(
    svgEl(
      "text",
      {
        x: X1,
        y: MY - 15,
        "font-size": "11.5",
        "text-anchor": "end",
        fill: "#64748b",
      },
      t("gauge.missedNow", {
        missed,
        limit: LIMIT,
        pct: ((missed / LIMIT) * 100).toFixed(1),
      }),
    ),
  );
  svg.appendChild(
    svgEl("rect", { x: X0, y: MY, width: BW, height: MH, fill: "#f8fafc" }),
  );

  // Várható év végi előrejelzés sraffozása (2. fülön)
  // Wrapped in a <g> so the burn-up legend chip can toggle its visibility.
  if (
    activeTab === "log" &&
    pred &&
    pred.hasData &&
    pred.expected !== undefined &&
    pred.expected > missed
  ) {
    const g = svgEl("g", { class: "gauge-estimate-group" });
    const cx = hrX(missed),
      px = hrX(pred.expected);
    if (px > cx) {
      g.appendChild(
        svgEl("rect", {
          x: cx.toFixed(2),
          y: MY,
          width: (px - cx).toFixed(2),
          height: MH,
          fill: "url(#pHatch)",
        }),
      );
      g.appendChild(
        svgEl("line", {
          x1: px.toFixed(2),
          y1: MY - 6,
          x2: px.toFixed(2),
          y2: MY + MH + 6,
          stroke: warnProj ? "#d97706" : "#475569",
          "stroke-width": "1.8",
          "stroke-dasharray": "3,2",
          class: "gauge-estimate-line",
        }),
      );
      const anchor = px > X1 - 95 ? "end" : "middle";
      g.appendChild(
        svgEl(
          "text",
          {
            x: (px > X1 - 95 ? px - 4 : px).toFixed(2),
            y: MY + MH + 42,
            "font-size": "10",
            "font-weight": "700",
            "text-anchor": anchor,
            fill: warnProj ? "#b45309" : "#475569",
          },
          t("gauge.expectedEnd", { hours: pred.expected }),
        ),
      );
    }
    svg.appendChild(g);
  }

  // Recent-window estimate on the missed-hours bar (last 25 active days).
  // Violet styling keeps it visually distinct from the full-year estimate;
  // wrapped in its own <g> so the legend chip can toggle it too.
  if (
    activeTab === "log" &&
    recentPred &&
    recentPred.hasData &&
    recentPred.expected !== undefined &&
    recentPred.expected > missed
  ) {
    const g = svgEl("g", { class: "gauge-recent-group", "data-kind": "recent" });
    const cx = hrX(missed),
      rx = hrX(recentPred.expected);
    if (rx > cx) {
      g.appendChild(
        svgEl("rect", {
          x: cx.toFixed(2),
          y: MY,
          width: (rx - cx).toFixed(2),
          height: MH,
          fill: "rgba(124,58,237,0.15)",
        }),
      );
      g.appendChild(
        svgEl("line", {
          x1: rx.toFixed(2),
          y1: MY - 6,
          x2: rx.toFixed(2),
          y2: MY + MH + 6,
          stroke: "#7c3aed",
          "stroke-width": "1.8",
          "stroke-dasharray": "4,4",
          class: "gauge-recent-line",
        }),
      );
      const anchor = rx > X1 - 120 ? "end" : "middle";
      g.appendChild(
        svgEl(
          "text",
          {
            x: (rx > X1 - 120 ? rx - 4 : rx).toFixed(2),
            y: MY + MH + 54,
            "font-size": "10",
            "font-weight": "700",
            "text-anchor": anchor,
            fill: "#7c3aed",
          },
          t("gauge.expectedEndRecent", { hours: recentPred.expected }),
        ),
      );
    }
    svg.appendChild(g);
  }

  // Aktuális mulasztott órák kitöltése
  const mx = hrX(missed);
  if (missed > 0) {
    svg.appendChild(
      svgEl("rect", {
        x: X0,
        y: MY,
        width: (mx - X0).toFixed(2),
        height: MH,
        fill: isAhead ? "#fca5a5" : "#6ee7b7",
      }),
    );
    svg.appendChild(
      svgEl("line", {
        x1: mx.toFixed(2),
        y1: MY,
        x2: mx.toFixed(2),
        y2: MY + MH,
        stroke: isAhead ? "#dc2626" : "#059669",
        "stroke-width": "2.2",
      }),
    );
  }

  // 5 és 10 órás skálák
  for (let h = 0; h <= LIMIT; h += 5) {
    const x = hrX(h).toFixed(2),
      is10 = h % 10 === 0,
      is50 = h % 50 === 0;
    if (h > 0 && h < LIMIT) {
      svg.appendChild(
        svgEl("line", {
          x1: x,
          y1: MY,
          x2: x,
          y2: MY + MH,
          stroke: is10 ? "rgba(15,23,42,0.16)" : "rgba(15,23,42,0.07)",
          "stroke-width": is10 ? (is50 ? "1.0" : "0.75") : "0.55",
        }),
      );
    }
    svg.appendChild(
      svgEl("line", {
        x1: x,
        y1: MY - (is10 ? 6 : 3.5),
        x2: x,
        y2: MY,
        stroke: is10 ? "#1e293b" : "#64748b",
        "stroke-width": is10 ? "0.95" : "0.65",
      }),
    );
    svg.appendChild(
      svgEl("line", {
        x1: x,
        y1: MY + MH,
        x2: x,
        y2: MY + MH + (is10 ? 11 : 6),
        stroke: is10 ? "#0f172a" : "#64748b",
        "stroke-width": is10 ? "1.05" : "0.65",
      }),
    );
    if (is10) {
      svg.appendChild(
        svgEl(
          "text",
          {
            x,
            y: MY + MH + 24,
            "font-size": is50 ? "11" : "10",
            "font-weight": is50 ? "700" : "500",
            "text-anchor": "middle",
            fill: "#0f172a",
          },
          String(h),
        ),
      );
    }
  }
  svg.appendChild(
    svgEl("rect", {
      x: X0,
      y: MY,
      width: BW,
      height: MH,
      fill: "none",
      stroke: "#0f172a",
      "stroke-width": "1.8",
    }),
  );

  box.appendChild(svg);
}

/**
 * Render the burn-up chart as an SVG overlay inside the gauge container.
 * Only shown on the "log" tab when at least one absence is logged.
 */
export function renderBurnupChart(
  cal: Calendar,
  logs: LogItem[],
  pred: Prediction,
  recentPred: Prediction,
  activeTab: AppState["activeTab"],
): void {
  const box = byId("gauge-container");
  if (!box) return;

  // Remove any previous burn-up overlay before re-rendering.
  box.querySelectorAll(".burnup-overlay").forEach((el) => el.remove());
  box.querySelectorAll(".burnup-legend").forEach((el) => el.remove());

  if (activeTab !== "log" || !logs.length) return;

  const points = computeBurnupPoints(cal, logs);
  if (!points.length) return;

  const total = logs.reduce((s, x) => s + Number(x.hours), 0);
  const color = burnupGradientColor(total);

  const W = 1060,
    H = 440,
    X0 = 32,
    X1 = 1028,
    BW = X1 - X0;
  // Overlay the FIRST gauge (elapsed teaching time), whose x axis maps to dates.
  const TY = 72,
    TH = 76;
  const N = Math.max(1, cal.totalActive);

  // Horizontal axis: same active-day mapping as the first gauge, so calendar
  // dates line up with its month/week scale.
  const dateX = (utc: number) => {
    let pos = 0;
    for (const d of cal.activeDays) {
      if (d.utc <= utc) pos++;
      else break;
    }
    return X0 + (pos / N) * BW;
  };
  // Vertical axis: cumulative hours 0..LIMIT (clamped), inverted for SVG.
  const hourY = (h: number) => TY + TH - (Math.min(h, LIMIT) / LIMIT) * TH;

  const svg = svgEl("svg", {
    viewBox: `0 0 ${W} ${H}`,
    class: "burnup-overlay burnup-svg",
  });

  // Area fill under the curve (from the first point back to the baseline).
  const firstX = dateX(points[0]!.utc).toFixed(2);
  const lastX = dateX(points[points.length - 1]!.utc).toFixed(2);
  let areaD = `M ${firstX} ${hourY(0).toFixed(2)}`;
  let lineD = `M ${firstX} ${hourY(points[0]!.clamped).toFixed(2)}`;
  points.forEach((p) => {
    const px = dateX(p.utc).toFixed(2);
    const py = hourY(p.clamped).toFixed(2);
    areaD += ` L ${px} ${py}`;
    lineD += ` L ${px} ${py}`;
  });
  areaD += ` L ${lastX} ${hourY(0).toFixed(2)} Z`;

  svg.appendChild(
    svgEl("path", {
      d: areaD,
      fill: color,
      "fill-opacity": "0.25",
      class: "burnup-area",
    }),
  );
  svg.appendChild(
    svgEl("path", {
      d: lineD,
      fill: "none",
      stroke: color,
      "stroke-width": "2",
      class: "burnup-line",
    }),
  );

  // Limit line at 250h.
  svg.appendChild(
    svgEl("line", {
      x1: X0,
      y1: hourY(LIMIT).toFixed(2),
      x2: X1,
      y2: hourY(LIMIT).toFixed(2),
      stroke: "#dc2626",
      "stroke-width": "1",
      "stroke-dasharray": "4,3",
      class: "burnup-limit",
    }),
  );

  // One marker per logged day (clamped to the limit).
  points.forEach((p) => {
    svg.appendChild(
      svgEl("circle", {
        cx: dateX(p.utc).toFixed(2),
        cy: hourY(p.clamped).toFixed(2),
        r: "2",
        fill: color,
        class: "burnup-marker",
        "data-iso": p.iso,
        "data-hours": p.clamped,
        "data-cumulative": p.cumulative,
        "data-tooltip": burnupTooltipText(p.iso, p.cumulative, p.ratio),
      }),
    );
  });

  // Estimation point and dotted line from last point to estimation.
  // Wrapped in a <g> so the legend chip can toggle its visibility.
  const estimate = computeBurnupEstimate(cal, pred);
  const fullGroup = svgEl("g", {
    class: "burnup-estimate-group",
    "data-kind": "full",
  });
  svg.appendChild(fullGroup);
  if (estimate) {
    const lastPoint = points[points.length - 1]!;
    const lastPx = dateX(lastPoint.utc);
    const lastPy = hourY(lastPoint.clamped);
    const estPx = dateX(estimate.utc);
    const estPy = hourY(estimate.clamped);

    // Dotted line from last point to estimation
    fullGroup.appendChild(
      svgEl("line", {
        x1: lastPx.toFixed(2),
        y1: lastPy.toFixed(2),
        x2: estPx.toFixed(2),
        y2: estPy.toFixed(2),
        stroke: color,
        "stroke-width": "2",
        "stroke-dasharray": "4,4",
        class: "burnup-estimate-line",
      }),
    );

    // Estimation marker (diamond shape)
    const markerSize = 4;
    fullGroup.appendChild(
      svgEl("path", {
        d: `M ${estPx} ${estPy - markerSize} L ${estPx + markerSize} ${estPy} L ${estPx} ${estPy + markerSize} L ${estPx - markerSize} ${estPy} Z`,
        fill: color,
        stroke: "#fff",
        "stroke-width": "1",
        class: "burnup-estimate-marker",
        "data-kind": "full",
        "data-iso": estimate.iso,
        "data-hours": estimate.clamped,
        "data-expected": estimate.hours,
        "data-tooltip": burnupTooltipText(
          estimate.iso,
          estimate.hours,
          estimate.ratio,
        ),
      }),
    );

    // Estimation label
    const labelX = estPx > X1 - 80 ? estPx - 4 : estPx + 4;
    const labelAnchor = estPx > X1 - 80 ? "end" : "start";
    fullGroup.appendChild(
      svgEl(
        "text",
        {
          x: labelX.toFixed(2),
          y: (estPy - 8).toFixed(2),
          "font-size": "10",
          "font-weight": "600",
          "text-anchor": labelAnchor,
          fill: color,
          class: "burnup-estimate-label",
        },
        t("burnup.estimate", { hours: estimate.hours }),
      ),
    );
  }

  // Recent-only extrapolation overlay (last 25 active days window).
  // Wrapped in a <g> so the legend chip can toggle its visibility.
  const recent = computeBurnupEstimate(cal, recentPred, "recent");
  const recentGroup = svgEl("g", {
    class: "burnup-recent-group",
    "data-kind": "recent",
  });
  svg.appendChild(recentGroup);
  if (recent) {
    const lastPoint = points[points.length - 1]!;
    const lastPx = dateX(lastPoint.utc);
    const lastPy = hourY(lastPoint.clamped);
    const recPx = dateX(recent.utc);
    const recPy = hourY(recent.clamped);

    // Dotted line from last logged point to recent estimation
    recentGroup.appendChild(
      svgEl("line", {
        x1: lastPx.toFixed(2),
        y1: lastPy.toFixed(2),
        x2: recPx.toFixed(2),
        y2: recPy.toFixed(2),
        stroke: "#7c3aed",
        "stroke-width": "2",
        "stroke-dasharray": "4,4",
        class: "burnup-recent-line",
      }),
    );

    // Recent marker (triangle shape – visually distinct from the diamond)
    const triSize = 5;
    recentGroup.appendChild(
      svgEl("path", {
        d: `M ${recPx} ${recPy - triSize} L ${recPx + triSize} ${recPy + triSize} L ${recPx - triSize} ${recPy + triSize} Z`,
        fill: "#7c3aed",
        stroke: "#fff",
        "stroke-width": "1",
        class: "burnup-recent-marker",
        "data-kind": "recent",
        "data-iso": recent.iso,
        "data-hours": recent.clamped,
        "data-expected": recent.hours,
        "data-tooltip": burnupTooltipText(
          recent.iso,
          recent.hours,
          recent.ratio,
        ),
      }),
    );

    // Recent label
    const recLabelX = recPx > X1 - 80 ? recPx - 4 : recPx + 4;
    const recLabelAnchor = recPx > X1 - 80 ? "end" : "start";
    recentGroup.appendChild(
      svgEl(
        "text",
        {
          x: recLabelX.toFixed(2),
          y: (recPy + 14).toFixed(2),
          "font-size": "10",
          "font-weight": "600",
          "text-anchor": recLabelAnchor,
          fill: "#7c3aed",
          class: "burnup-recent-label",
        },
        t("burnup.recent", { hours: recent.hours }),
      ),
    );
  }

  box.appendChild(svg);
  attachBurnupTooltip(svg, box);
  attachBurnupLegend(box, svg, {
    full: !!estimate,
    recent: !!recent,
  });
}

/**
 * Render the burn-up legend as clickable chips below the gauge.
 * Each chip toggles the visibility of one prediction overlay (full-year
 * estimate / recent extrapolation) in BOTH diagrams: the burn-up chart
 * and the missed-hours bar (second gauge). Visibility is intentionally
 * NOT persisted – it resets on every full re-render.
 */
function attachBurnupLegend(
  box: HTMLElement,
  svg: SVGElement,
  kinds: { full: boolean; recent: boolean },
): void {
  const legend = document.createElement("div");
  legend.className = "burnup-legend";

  const addChip = (
    kind: "full" | "recent",
    label: string,
    swatchClass: string,
    groupClass: string,
    gaugeGroupClass: string,
  ) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "burnup-chip";
    chip.setAttribute("data-kind", kind);
    chip.setAttribute("aria-pressed", "true");
    const swatch = document.createElement("span");
    swatch.className = `burnup-swatch ${swatchClass}`;
    chip.appendChild(swatch);
    chip.appendChild(document.createTextNode(label));
    chip.onclick = () => {
      const off = chip.classList.toggle("off");
      chip.setAttribute("aria-pressed", off ? "false" : "true");
      const display = off ? "none" : "";
      // Toggle the overlay group in the burn-up chart AND the matching
      // estimate overlay on the missed-hours bar (gauge SVG).
      svg.querySelectorAll(`.${groupClass}`).forEach((el) => {
        (el as SVGElement).style.display = display;
      });
      box.querySelectorAll(`.${gaugeGroupClass}`).forEach((el) => {
        (el as SVGElement).style.display = display;
      });
    };
    legend.appendChild(chip);
  };

  if (kinds.full) {
    addChip(
      "full",
      t("burnup.legendFull"),
      "swatch-diamond",
      "burnup-estimate-group",
      "gauge-estimate-group",
    );
  }
  if (kinds.recent) {
    addChip(
      "recent",
      t("burnup.legendRecent"),
      "swatch-triangle",
      "burnup-recent-group",
      "gauge-recent-group",
    );
  }
  if (legend.childNodes.length) box.appendChild(legend);
}

/**
 * Attach a custom HTML tooltip to the burn-up chart.
 * Markers carry a pre-computed `data-tooltip` attribute; hovering shows it
 * in a floating div positioned near the cursor.
 */
function attachBurnupTooltip(svg: SVGElement, box: HTMLElement): void {
  const tip = document.createElement("div");
  tip.className = "burnup-tooltip";
  tip.hidden = true;
  box.appendChild(tip);

  const show = (e: Event) => {
    const target = e.target as Element;
    const text = target.getAttribute?.("data-tooltip");
    if (!text) return;
    tip.textContent = text;
    tip.hidden = false;
    move(e);
  };
  const move = (e: Event) => {
    if (tip.hidden) return;
    const rect = box.getBoundingClientRect();
    const me = e as MouseEvent;
    tip.style.left = `${me.clientX - rect.left + 12}px`;
    tip.style.top = `${me.clientY - rect.top + 12}px`;
  };
  const hide = () => {
    tip.hidden = true;
  };

  svg.addEventListener("mouseover", show);
  svg.addEventListener("mousemove", move);
  svg.addEventListener("mouseout", hide);
}

/** Render header subtitle, KPI strip and alert messages. */
export function renderStatus(
  cal: Calendar,
  missed: number,
  pred: Prediction,
  recentPred: Prediction | undefined,
  activeTab: AppState["activeTab"],
): void {
  const { headerSub, kpis, messages } = computeStatus(
    cal,
    missed,
    pred,
    activeTab,
    recentPred,
  );

  const headerSubEl = byId("header-sub");
  if (headerSubEl) headerSubEl.textContent = headerSub;

  const kpiStrip = byId("kpi-strip");
  if (kpiStrip) {
    kpiStrip.innerHTML = kpis
      .map(
        (k) => `<div class="kpi">${k.label}: <strong>${k.value}</strong></div>`,
      )
      .join("");
  }

  const alertsContainer = byId("alerts-container");
  if (alertsContainer) {
    alertsContainer.innerHTML = messages
      .map(
        (m) =>
          `<div class="alert ${m.cls}"><span>${m.icon}</span><div>${m.txt}</div></div>`,
      )
      .join("");
  }
}

/** Render the quick-pick date chips above the log form. */
export function renderDateChips(cal: Calendar, cb: RenderCallbacks): void {
  const inp = inputById("log-date");
  if (!inp) return;
  if (!inp.value) inp.value = cal.tISO;

  const chips = computeDateChips(cal);

  const wrap = byId("date-chips");
  if (!wrap) return;
  wrap.innerHTML = "";
  chips.forEach((c) => {
    const b = makeButton(
      "chip" + (inp.value === c.iso ? " selected" : ""),
      c.lbl,
      () => {
        inp.value = c.iso;
        renderDateChips(cal, cb);
      },
    );
    wrap.appendChild(b);
  });
}

/** Render the log list, undo bar and prediction card. */
export function renderLogs(
  state: AppState,
  cal: Calendar,
  pred: Prediction,
  lastDeleted: LogItem | null,
  cb: RenderCallbacks,
): void {
  const list = byId("log-list");
  if (!list) return;
  const { sorted, sum } = sortedLogs(state.logs);

  const logCount = byId("log-count");
  const logSum = byId("log-sum");
  if (logCount) logCount.textContent = t("log.count", { n: sorted.length });
  if (logSum) logSum.textContent = t("log.sum", { sum });

  const undoWrap = byId("undo-wrap");
  if (undoWrap) {
    if (lastDeleted) {
      undoWrap.innerHTML = `<div class="undo-bar"><span>${t("log.undoBar", { date: fmtDate(lastDeleted.date), hours: lastDeleted.hours })}</span><button type="button" id="btn-undo">${t("log.undo")}</button></div>`;
      const btnUndo = byId("btn-undo");
      if (btnUndo) btnUndo.onclick = cb.onUndo;
    } else {
      undoWrap.innerHTML = "";
    }
  }

  if (!sorted.length) {
    list.innerHTML = `<div class="log-empty">${t("log.empty")}</div>`;
  } else {
    list.innerHTML = "";
    sorted.forEach((item) => {
      const itemTs = parseISO(item.date);
      const out = itemTs < cal.sUTC || itemTs > cal.eUTC;
      const note = out
        ? `<span class="badge">${t("log.badgeOutside")}</span>`
        : !cal.activeSet.has(item.date)
          ? `<span class="badge">${t("log.badgeInactive")}</span>`
          : "";

      const row = document.createElement("div");
      row.className = "log-row";
      row.setAttribute("data-date", item.date);
      row.innerHTML = `
        <div><strong>${fmtDate(item.date)}</strong>${note}</div>
        <div class="row-acts">
          <button type="button" class="mini-btn" data-a="dec">−</button>
          <span class="h-pill">${t("log.hours", { h: item.hours })}</span>
          <button type="button" class="mini-btn" data-a="inc">+</button>
          <button type="button" class="mini-btn del" data-a="del" title="${t("log.remove")}">×</button>
        </div>
      `;
      const decBtn = row.querySelector(
        '[data-a="dec"]',
      ) as HTMLButtonElement | null;
      const incBtn = row.querySelector(
        '[data-a="inc"]',
      ) as HTMLButtonElement | null;
      const delBtn = row.querySelector(
        '[data-a="del"]',
      ) as HTMLButtonElement | null;
      if (decBtn) decBtn.onclick = () => cb.onLogChange(item.date, -1);
      if (incBtn) incBtn.onclick = () => cb.onLogChange(item.date, 1);
      if (delBtn) delBtn.onclick = () => cb.onLogRemove(item.date);
      list.appendChild(row);
    });
  }

  // Előrejelző kártya
  const pCard = byId("pred-panel");
  if (!pCard) return;
  if (!pred.hasData) {
    pCard.innerHTML = `
      <h3>${t("pred.titleEmpty")}</h3>
      <div style="font-size:13.5px;color:var(--muted);padding:8px 0;">${t("pred.emptyHint")}</div>
      <div class="pred-note">${t("pred.modelNote")}</div>
    `;
  } else {
    const col =
      pred.expected !== undefined && pred.expected >= LIMIT
        ? "var(--danger)"
        : pred.upper85 !== undefined && pred.upper85 >= LIMIT
          ? "var(--warn)"
          : "var(--ok)";
    const remAllow = Math.max(0, LIMIT - pred.totalLogged);
    const safeWk =
      pred.remDays !== undefined && pred.remDays > 0
        ? ((remAllow / pred.remDays) * 5).toFixed(1)
        : "0.0";
    pCard.innerHTML = `
      <h3>${t("pred.title")}</h3>
      <div class="pred-big" style="color:${col};">${t("pred.expected", { hours: pred.expected ?? 0 })}</div>
      <div style="font-size:13px;color:var(--muted);">${t("pred.band85")} <strong>${t("pred.band85Value", { lower: pred.lower85 ?? 0, upper: pred.upper85 ?? 0 })}</strong></div>
      <div class="pred-list">
        <div class="pred-item"><span>${t("pred.linear")}</span><strong>${pred.linear} óra</strong></div>
        <div class="pred-item"><span>${t("pred.modelledRate")}</span><strong>${t("pred.modelledRateValue", { rate: (pred.dailyRate !== undefined ? pred.dailyRate * 5 : 0).toFixed(1) })}</strong></div>
        <div class="pred-item"><span>${t("pred.remDays")}</span><strong>${t("pred.remDaysValue", { n: pred.remDays ?? 0 })}</strong></div>
        <div class="pred-item"><span>${t("pred.remAllow", { limit: LIMIT })}</span><strong>${t("pred.remAllowValue", { hours: remAllow, perWeek: safeWk })}</strong></div>
        ${pred.hitDate ? `<div class="pred-item" style="color:var(--danger);font-weight:700;"><span>${t("pred.hitDate", { limit: LIMIT })}</span><strong>${fmtDate(pred.hitDate)}</strong></div>` : ""}
      </div>
      <div class="pred-note">${t("pred.footerNote")}</div>
    `;
  }
}

/** Render the vacations config table. */
export function renderVacations(state: AppState, cb: RenderCallbacks): void {
  const cfgStart = inputById("cfg-start");
  const cfgEnd = inputById("cfg-end");
  if (cfgStart) cfgStart.value = state.schoolStart;
  if (cfgEnd) cfgEnd.value = state.schoolEnd;
  const tb = byId("vac-tbody");
  if (!tb) return;
  tb.innerHTML = "";

  state.vacations.forEach((v, idx) => {
    const tr = document.createElement("tr");
    const safeName = String(v.name || "").replace(/"/g, "&quot;");
    tr.innerHTML = `
      <td><input type="text" value="${safeName}" data-f="name"></td>
      <td><input type="date" value="${v.start || ""}" data-f="start"></td>
      <td><input type="date" value="${v.end || ""}" data-f="end"></td>
      <td style="text-align:right;"><button type="button" class="mini-btn del">×</button></td>
    `;
    tr.querySelectorAll("input").forEach((inp) => {
      inp.onchange = (e) => {
        const target = e.target as HTMLInputElement;
        const f = target.getAttribute("data-f") as "name" | "start" | "end";
        if (f) cb.onVacationChange(idx, f, target.value);
      };
    });
    const delBtn = tr.querySelector(".del") as HTMLButtonElement | null;
    if (delBtn) delBtn.onclick = () => cb.onVacationRemove(idx);
    tb.appendChild(tr);
  });
}

/** Sync tab buttons and panel visibility with the active tab. */
export function renderTabs(activeTab: AppState["activeTab"]): void {
  document
    .querySelectorAll(".tab-btn")
    .forEach((b) =>
      b.classList.toggle("active", b.getAttribute("data-tab") === activeTab),
    );
  const panelSummary = byId("panel-summary");
  const panelLog = byId("panel-log");
  const panelVacations = byId("panel-vacations");
  if (panelSummary)
    panelSummary.classList.toggle("active", activeTab === "summary");
  if (panelLog) panelLog.classList.toggle("active", activeTab === "log");
  if (panelVacations)
    panelVacations.classList.toggle("active", activeTab === "vacations");
}

/** Sync the summary-mode hours input/slider with state. */
export function renderSummaryInputs(summaryHours: number): void {
  const sumInp = inputById("sum-input");
  const sumSld = inputById("sum-slider");
  if (sumInp) sumInp.value = String(summaryHours);
  if (sumSld) sumSld.value = String(summaryHours);
}

/**
 * Render the header language picker: the trigger button label and the
 * menu items (one per supported locale, check-marked on the active one).
 */
export function renderLangMenu(
  active: Locale,
  onPick: (locale: Locale) => void,
): void {
  const menu = byId("lang-menu");
  const btn = byId("lang-btn");
  if (!menu || !btn) return;

  const current = LOCALES.find((l) => l.id === active);
  const label = byId("lang-current");
  if (current && label) label.textContent = current.label;

  menu.innerHTML = "";
  for (const loc of LOCALES) {
    const li = document.createElement("li");
    li.setAttribute("role", "none");
    const item = document.createElement("button");
    item.type = "button";
    item.className = "lang-item";
    item.setAttribute("role", "menuitemradio");
    item.setAttribute("aria-checked", String(loc.id === active));
    item.dataset.locale = loc.id;

    const nameSpan = document.createElement("span");
    nameSpan.className = "lang-item-label";
    nameSpan.textContent = loc.label;

    const check = document.createElement("span");
    check.className = "lang-check";
    check.setAttribute("aria-hidden", "true");
    check.textContent = "✓";

    item.append(nameSpan, check);
    item.onclick = () => onPick(loc.id);
    li.appendChild(item);
    menu.appendChild(li);
  }
}

/** Render the build version in the footer (deployment validation aid). */
export function renderVersion(): void {
  const footer = byId("app-footer");
  if (!footer) return;
  footer.textContent = formatVersion(APP_VERSION);
}

// ---- Export / import dialog & toast ----

/** Callbacks for the export/import dialog. */
export interface TransferDialogCallbacks {
  onExport: (groups: {
    logs: boolean;
    vacations: boolean;
    schoolConfig: boolean;
  }) => void;
  onImportConfirm: (opts: {
    logs: boolean;
    vacations: boolean;
    schoolConfig: boolean;
    append: boolean;
  }) => void;
  onDialogClose: () => void;
}

/** Close and clear the modal dialog. */
export function closeDialog(): void {
  const overlay = byId("dialog-overlay");
  const box = byId("dialog-box");
  if (overlay) overlay.hidden = true;
  if (box) box.innerHTML = "";
}

/** Show a transient toast message in the header area. */
export function showToast(message: string, isError = false): void {
  const wrap = byId("toast-container");
  if (!wrap) return;
  const el = document.createElement("div");
  el.className = isError ? "toast toast-error" : "toast";
  el.textContent = message;
  wrap.appendChild(el);
  setTimeout(() => el.remove(), 4000);
}

/** Render the export dialog with the three group checkboxes. */
export function renderExportDialog(cb: TransferDialogCallbacks): void {
  const overlay = byId("dialog-overlay");
  const box = byId("dialog-box");
  if (!overlay || !box) return;
  box.innerHTML = "";

  const title = document.createElement("h2");
  title.className = "dialog-title";
  title.textContent = t("transfer.exportTitle");
  box.appendChild(title);

  const groups: Array<{
    key: "logs" | "vacations" | "schoolConfig";
    label: string;
  }> = [
    { key: "logs", label: t("transfer.groupLogs") },
    { key: "vacations", label: t("transfer.groupVacations") },
    { key: "schoolConfig", label: t("transfer.groupSchool") },
  ];

  const list = document.createElement("div");
  list.className = "dialog-groups";
  const checks: Record<string, HTMLInputElement> = {};
  for (const g of groups) {
    const label = document.createElement("label");
    label.className = "dialog-check";
    const inp = document.createElement("input");
    inp.type = "checkbox";
    inp.checked = true;
    inp.dataset.group = g.key;
    checks[g.key] = inp;
    label.appendChild(inp);
    label.appendChild(document.createTextNode(g.label));
    list.appendChild(label);
  }
  box.appendChild(list);

  const btnRow = document.createElement("div");
  btnRow.className = "dialog-buttons";
  const exportBtn = makeButton("btn-pri", t("transfer.exportFile"));
  exportBtn.id = "btn-export-confirm";
  const updateDisabled = () => {
    exportBtn.disabled = !groups.some((g) => checks[g.key]!.checked);
  };
  for (const g of groups) checks[g.key]!.onchange = updateDisabled;
  updateDisabled();
  exportBtn.onclick = () => {
    cb.onExport({
      logs: checks.logs!.checked,
      vacations: checks.vacations!.checked,
      schoolConfig: checks.schoolConfig!.checked,
    });
  };
  const cancelBtn = makeButton("btn-sec", t("transfer.cancel"), () =>
    cb.onDialogClose(),
  );
  cancelBtn.id = "btn-export-cancel";
  btnRow.appendChild(exportBtn);
  btnRow.appendChild(cancelBtn);
  box.appendChild(btnRow);

  overlay.hidden = false;
}

/** Import dialog model prepared by the app layer. */
export interface ImportDialogModel {
  present: { logs: boolean; vacations: boolean; schoolConfig: boolean };
  skipped: { logs: number; vacations: number };
  hasExistingData: boolean;
}

/** Render the import dialog for a parsed file. */
export function renderImportDialog(
  model: ImportDialogModel,
  cb: TransferDialogCallbacks,
): void {
  const overlay = byId("dialog-overlay");
  const box = byId("dialog-box");
  if (!overlay || !box) return;
  box.innerHTML = "";

  const title = document.createElement("h2");
  title.className = "dialog-title";
  title.textContent = t("transfer.importTitle");
  box.appendChild(title);

  const groups: Array<{
    key: "logs" | "vacations" | "schoolConfig";
    label: string;
  }> = [
    { key: "logs", label: t("transfer.groupLogs") },
    { key: "vacations", label: t("transfer.groupVacations") },
    { key: "schoolConfig", label: t("transfer.groupSchool") },
  ];

  const list = document.createElement("div");
  list.className = "dialog-groups";
  const checks: Record<string, HTMLInputElement> = {};
  for (const g of groups) {
    const label = document.createElement("label");
    label.className = "dialog-check";
    const inp = document.createElement("input");
    inp.type = "checkbox";
    inp.dataset.group = g.key;
    inp.disabled = !model.present[g.key];
    inp.checked = model.present[g.key];
    checks[g.key] = inp;
    label.appendChild(inp);
    label.appendChild(document.createTextNode(g.label));
    list.appendChild(label);
  }
  box.appendChild(list);

  // Append option: visible only when the file has logs and Logs is checked.
  const appendLabel = document.createElement("label");
  appendLabel.className = "dialog-check dialog-append";
  const appendInp = document.createElement("input");
  appendInp.type = "checkbox";
  appendInp.id = "import-append";
  appendLabel.appendChild(appendInp);
  appendLabel.appendChild(document.createTextNode(t("transfer.appendOption")));
  const syncAppend = () => {
    appendLabel.style.display =
      model.present.logs && checks.logs!.checked ? "" : "none";
    if (!checks.logs!.checked) appendInp.checked = false;
  };
  checks.logs!.onchange = syncAppend;
  syncAppend();
  box.appendChild(appendLabel);

  // Warnings: replace warning + skipped-entry counts.
  const totalSkipped = model.skipped.logs + model.skipped.vacations;
  if (model.hasExistingData) {
    const warn = document.createElement("div");
    warn.className = "dialog-warn";
    warn.id = "import-replace-warn";
    warn.innerHTML = t("transfer.replaceWarn");
    box.appendChild(warn);
  }
  if (totalSkipped > 0) {
    const warn = document.createElement("div");
    warn.className = "dialog-warn";
    warn.id = "import-skipped-warn";
    warn.textContent = t("transfer.skippedWarn", { count: totalSkipped });
    box.appendChild(warn);
  }

  const btnRow = document.createElement("div");
  btnRow.className = "dialog-buttons";
  const confirmBtn = makeButton("btn-pri", t("transfer.importFile"));
  confirmBtn.id = "btn-import-confirm";
  confirmBtn.onclick = () => {
    cb.onImportConfirm({
      logs: checks.logs!.checked,
      vacations: checks.vacations!.checked,
      schoolConfig: checks.schoolConfig!.checked,
      append: appendInp.checked,
    });
  };
  const cancelBtn = makeButton("btn-sec", t("transfer.cancel"), () =>
    cb.onDialogClose(),
  );
  cancelBtn.id = "btn-import-cancel";
  btnRow.appendChild(confirmBtn);
  btnRow.appendChild(cancelBtn);
  box.appendChild(btnRow);

  overlay.hidden = false;
}
