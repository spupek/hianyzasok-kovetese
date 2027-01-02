// English message dictionary. Keys mirror ./hu.ts exactly (enforced by
// i18n.spec.ts). Placeholders use {name} syntax, filled by t() in ./index.ts.

export const EN = {
  // ---- Page / header (index.html + app.ts) ----
  "page.title": "Interactive School Year and Absence Tracker - 2026/2027",
  "header.title": "Tracking the school year and missed lessons",
  "header.sub": "Active teaching weeks (excluding vacations)",
  "btn.print": "Print (A4 landscape)",
  "btn.clear": "Delete data",
  "btn.clearConfirm": "Are you sure? (Click again)",
  "btn.export": "Export",
  "btn.import": "Import",

  // ---- Export / import dialog ----
  "transfer.exportTitle": "Export data",
  "transfer.importTitle": "Import data",
  "transfer.groupLogs": "Log",
  "transfer.groupVacations": "Vacations",
  "transfer.groupSchool": "School year start/end",
  "transfer.exportFile": "Export file",
  "transfer.importFile": "Confirm import",
  "transfer.cancel": "Cancel",
  "transfer.replaceWarn":
    "<strong>Warning:</strong> importing the selected groups deletes the current data (log, vacations, school year dates).",
  "transfer.appendOption": "Append instead of replacing",
  "transfer.appendHint":
    "Overwrites existing entries with the same date and adds new ones.",
  "transfer.skippedWarn":
    "<strong>Warning:</strong> {count} invalid entries will be skipped during import.",
  "transfer.toastError": "The file cannot be imported: invalid format or missing version.",
  "transfer.toastDone": "Import complete.",

  // ---- Tabs ----
  "tab.summary": "1. Simple summary (0-{limit})",
  "tab.log": "2. Detailed log and prediction",
  "tab.vacations": "Vacation settings",

  // ---- Summary tab ----
  "summary.hoursSuffix": "{limit} hours",
  "summary.hint":
    "Set the total number of missed lessons so far (0-{limit}). The bar below is colored immediately and warns when it gets ahead of the elapsed teaching time.",

  // ---- Log tab ----
  "log.quickTitle": "Quick logging (one click per hours count)",
  "log.customHours": "Other hours count for the selected day:",
  "log.add": "Add",
  "log.presetHours": "+{h} hours",
  "log.count": "Logged days ({n})",
  "log.sum": "Total: {sum} hours",
  "log.empty":
    "No absence logged yet. Pick a date above and click an hours button (e.g. <strong>+6 hours</strong>)!",
  "log.hours": "{h} hours",
  "log.badgeOutside": "outside school year",
  "log.badgeInactive": "vacation / weekend",
  "log.remove": "Delete",
  "log.undoBar": "Deleted: {date} ({hours} hours)",
  "log.undo": "Undo",
  "chip.today": "Today",
  "chip.yesterday": "Yesterday",

  // ---- Prediction card ----
  "pred.titleEmpty": "End-of-year prediction",
  "pred.emptyHint":
    "Log absences on the left to calculate the expected total hours by the end of the school year.",
  "pred.modelNote":
    "<strong>Model:</strong> <em>Empirical Bayes on active teaching days + last 5 weeks' trend + winter/spring seasonality</em> projected onto active teaching days, with an 85% risk band.",
  "pred.title": "Expected end-of-year total",
  "pred.expected": "~{hours} hours",
  "pred.band85": "85% probability band:",
  "pred.band85Value": "{lower} - {upper} hours",
  "pred.linear": "Raw linear projection:",
  "pred.modelledRate": "Modelled pace:",
  "pred.modelledRateValue": "{rate} hours / teaching week",
  "pred.remDays": "Remaining teaching days:",
  "pred.remDaysValue": "{n} days",
  "pred.remAllow": "Remaining allowance up to {limit}:",
  "pred.remAllowValue": "{hours} hours (max. {perWeek} hours/week)",
  "pred.hitDate": "Expected to reach {limit} hours:",
  "pred.footerNote":
    "The estimate combines the full-year Bayes-stabilized rate, the trend of the last 5 teaching weeks, and the seasonal illness curve.",

  // ---- Vacations tab ----
  "vac.startLabel": "First teaching day of the school year",
  "vac.endLabel": "Last teaching day of the school year",
  "vac.reset": "Restore defaults for 2026/2027",
  "vac.colName": "Vacation / public holiday name",
  "vac.colStart": "Start (first day)",
  "vac.colEnd": "End (last day)",
  "vac.colRemove": "Delete",
  "vac.add": "+ Add new vacation / non-teaching day",
  "vac.newName": "New vacation / non-teaching day",
  "vac.hint":
    "For a one-day holiday or non-teaching day, use the same start and end date. Settings are saved automatically in the browser.",

  // ---- Gauge (SVG) ----
  "gauge.title": "ELAPSED TEACHING TIME OF THE SCHOOL YEAR (EXCLUDING VACATIONS)",
  "gauge.weeks": "{n} teaching weeks ({days} teaching days)",
  "gauge.weekUnit": "week",
  "gauge.today": "TODAY: {pct}% (proportional: {hours} hours)",
  "gauge.missedTitle": "NUMBER OF MISSED LESSONS",
  "gauge.missedNow": "Currently: {missed} / {limit} hours ({pct}%)",
  "gauge.expectedEnd": "▲ Expected at year end: ~{hours} hours",
  "gauge.expectedEndRecent": "▲ Expected at year end (recent pace): ~{hours} hours",

  // ---- Burn-up chart ----
  "burnup.estimate": "~{hours} hours",
  "burnup.recent": "~{hours} hours (recent pace)",
  "burnup.tooltip": "{date}: {hours} hours ({pct}% of the limit)",
  "burnup.legendFull": "Estimate: based on the full year to date",
  "burnup.legendRecent": "Estimate: based on the last 25 teaching days",

  // ---- Status / KPI strip (domain/logic.ts) ----
  "status.headerSub":
    "School year: {start} - {end} | Active teaching weeks (excluding vacations)",
  "status.modeSummary": "Simple summary",
  "status.modeLog": "Detailed log",
  "status.kpiToday": "Today's date",
  "status.kpiElapsed": "Elapsed teaching days",
  "status.kpiMissed": "Missed hours ({mode})",
  "status.kpiAllowed": "Time-proportional limit today",
  "status.kpiAllowedValue": "{hours} hours",
  "status.msgLimitExceeded":
    "<strong>You have reached or exceeded the {limit}-hour limit!</strong> Current absences: <strong>{missed} hours</strong>.",
  "status.msgAhead":
    "<strong>Warning - the absence bar has outpaced the teaching time bar!</strong> <strong>{timePct}%</strong> of the teaching time has elapsed, but <strong>{missPct}% ({missed} hours)</strong> of the {limit}-hour allowance is already gone ({over} hours above the proportional level).",
  "status.msgOk":
    "<strong>Within the time-proportional band:</strong> the absence ratio ({missPct}%) does not outpace the elapsed teaching time ({timePct}%). Margin compared to today's proportional level: <strong>{margin} hours</strong>.",
  "status.msgPredHit":
    "<strong>Prediction alert ({limit}+ hours):</strong> based on the logged absences, <strong>~{expected} missed hours</strong> are expected by the end of the school year (85% band: {lower}-{upper} hours), so the {limit}-hour limit may be reached!",
  "status.msgPredHitDate": " Estimated reach date: <strong>{date}</strong>.",
  "status.msgPredWarn":
    "<strong>Prediction heads-up:</strong> the expected end-of-year value is <strong>~{expected} hours</strong>, but the upper risk band (<strong>{upper} hours</strong>) reaches {limit} hours during a longer illness wave.",
  "status.msgPredRecentHit":
    "<strong>Prediction alert ({limit}+ hours – recent pace):</strong> at the absence pace of the last 25 school days, <strong>~{expected} missed hours</strong> are expected by the end of the school year, so the {limit}-hour limit may be reached!",
  "status.msgPredRecentDate":
    " Recent-pace estimated date of reaching the limit: <strong>{date}</strong>.",
} as const;