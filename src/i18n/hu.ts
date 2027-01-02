// Hungarian message dictionary. Keys are grouped by area of the UI.
// Placeholders use {name} syntax and are filled by t() in ./index.ts.

export const HU = {
  // ---- Page / header (index.html + app.ts) ----
  "page.title": "Interaktív Tanév és Hiányzás Követő - 2026/2027",
  "header.title": "Tanév és mulasztott tanórák követése",
  "header.sub": "Aktív tanítási hetek (szünetek nélkül)",
  "btn.print": "Nyomtatás (A4 fekvő)",
  "btn.clear": "Adatok törlése",
  "btn.clearConfirm": "Biztosan törlöd? (Kattints újra)",
  "btn.export": "Adatok kimentése",
  "btn.import": "Adatok betöltése",

  // ---- Export / import dialog ----
  "transfer.exportTitle": "Adatok exportálása",
  "transfer.importTitle": "Adatok importálása",
  "transfer.groupLogs": "Napló",
  "transfer.groupVacations": "Szünetek",
  "transfer.groupSchool": "Tanév kezdete/vége",
  "transfer.exportFile": "Fájl exportálása",
  "transfer.importFile": "Import jóváhagyása",
  "transfer.cancel": "Mégse",
  "transfer.replaceWarn":
    "<strong>Figyelem:</strong> a kiválasztott csoportok importálása törli a jelenlegi adatokat (napló, szünetek, tanév dátumai).",
  "transfer.appendOption": "Csatolás a csere helyett",
  "transfer.appendHint":
    "A meglévő azonos dátumú bejegyzéseket felülírja, az újakat hozzáadja.",
  "transfer.skippedWarn":
    "<strong>Figyelem:</strong> {count} érvénytelen bejegyzés kimarad az importból.",
  "transfer.toastError":
    "A fájl nem importálható: érvénytelen formátum vagy hiányzó verzió.",
  "transfer.toastDone": "Az import kész.",

  // ---- Tabs ----
  "tab.summary": "1. Egyszerű összesítés (0-{limit})",
  "tab.log": "2. Tételes napló és előrejelzés",
  "tab.vacations": "Szünetek beállítása",

  // ---- Summary tab ----
  "summary.hoursSuffix": "{limit} óra",
  "summary.hint":
    "Állítsd be az eddig mulasztott összes tanóra számát (0-{limit}). Az alsó sáv azonnal kiszíneződik, és figyelmeztet, ha megelőzi a mai napig eltelt tanítási idő sávját.",

  // ---- Log tab ----
  "log.quickTitle": "Gyors rögzítés (1 kattintás az óraszámra)",
  "log.customHours": "Egyéb óraszám a kiválasztott naphoz:",
  "log.add": "Hozzáadás",
  "log.presetHours": "+{h} óra",
  "log.count": "Rögzített napok ({n})",
  "log.sum": "Összesen: {sum} óra",
  "log.empty":
    "Még nincs rögzített hiányzás. Válassz dátumot fent, és kattints egy óraszám gombra (pl. <strong>+6 óra</strong>)!",
  "log.hours": "{h} óra",
  "log.badgeOutside": "tanéven kívül",
  "log.badgeInactive": "szünet / hétvége",
  "log.remove": "Törlés",
  "log.undoBar": "Törölve: {date} ({hours} óra)",
  "log.undo": "Visszavonás",
  "chip.today": "Ma",
  "chip.yesterday": "Tegnap",

  // ---- Prediction card ----
  "pred.titleEmpty": "Év végi előrejelzés",
  "pred.emptyHint":
    "Rögzíts hiányzást a bal oldalon a tanév végi várható óraszám kiszámításához.",
  "pred.modelNote":
    "<strong>Modell:</strong> Aktív tanítási napokra vetített <em>Empirikus Bayes + utolsó 5 hetes trend + téli/tavaszi szezonalitás</em> és 85%-os kockázati sáv.",
  "pred.title": "Várható év végi összesítés",
  "pred.expected": "~{hours} óra",
  "pred.band85": "85%-os valószínűségi sáv:",
  "pred.band85Value": "{lower} - {upper} óra",
  "pred.linear": "Nyers lineáris vetítés:",
  "pred.modelledRate": "Modellezett ütem:",
  "pred.modelledRateValue": "{rate} óra / tanítási hét",
  "pred.remDays": "Hátralévő tanítási napok:",
  "pred.remDaysValue": "{n} nap",
  "pred.remAllow": "Maradék keret {limit}-ig:",
  "pred.remAllowValue": "{hours} óra (max. {perWeek} óra/hét)",
  "pred.hitDate": "{limit} óra várható elérése:",
  "pred.footerNote":
    "A becslés ötvözi a teljes tanéves Bayes-stabilizált rátát, az utolsó 5 tanítási hét trendjét és a szezonális megbetegedési görbét.",

  // ---- Vacations tab ----
  "vac.startLabel": "Tanév első tanítási napja",
  "vac.endLabel": "Tanév utolsó tanítási napja",
  "vac.reset": "Alapértelmezett 2026/2027 visszaállítása",
  "vac.colName": "Szünet / munkaszüneti nap megnevezése",
  "vac.colStart": "Kezdete (első nap)",
  "vac.colEnd": "Vége (utolsó nap)",
  "vac.colRemove": "Törlés",
  "vac.add": "+ Új szünet / tanítás nélküli nap hozzáadása",
  "vac.newName": "Új szünet / tanítás nélküli nap",
  "vac.hint":
    "Egynapos ünnep vagy tanítás nélküli munkanap esetén a kezdő és a záró dátum legyen azonos. A beállítások automatikusan mentődnek a böngészőbe.",

  // ---- Gauge (SVG) ----
  "gauge.title": "ELTELT TANÍTÁSI IDŐ A TANÉVBŐL (SZÜNETEK NÉLKÜL)",
  "gauge.weeks": "{n} tanítási hét ({days} tanítási nap)",
  "gauge.weekUnit": "hét",
  "gauge.today": "MA: {pct}% (arányos: {hours} óra)",
  "gauge.missedTitle": "MULASZTOTT TANÓRÁK SZÁMA",
  "gauge.missedNow": "Jelenleg: {missed} / {limit} óra ({pct}%)",
  "gauge.expectedEnd": "▲ Várható év vége: ~{hours} óra",
  "gauge.expectedEndRecent": "▲ Várható év vége (közeli ütem): ~{hours} óra",

  // ---- Burn-up chart ----
  "burnup.estimate": "~{hours} óra",
  "burnup.recent": "~{hours} óra ( közeli ütem)",
  "burnup.tooltip": "{date}: {hours} óra ({pct}% a limitből)",
  "burnup.legendFull": "Becslés: teljes eddig tanév alapján",
  "burnup.legendRecent": "Becslés: utolsó 25 tanítási nap alapján",

  // ---- Status / KPI strip (domain/logic.ts) ----
  "status.headerSub":
    "Tanítási év: {start} - {end} | Aktív tanítási hetek (szünetek nélkül)",
  "status.modeSummary": "Egyszerű összesítő",
  "status.modeLog": "Tételes napló",
  "status.kpiToday": "Mai dátum",
  "status.kpiElapsed": "Eltelt tanítási nap",
  "status.kpiMissed": "Mulasztott órák ({mode})",
  "status.kpiAllowed": "Időarányos határ ma",
  "status.kpiAllowedValue": "{hours} óra",
  "status.msgLimitExceeded":
    "<strong>Elérte vagy meghaladta a {limit} órás korlátot!</strong> Jelenlegi mulasztás: <strong>{missed} óra</strong>.",
  "status.msgAhead":
    "<strong>Figyelmeztetés - a mulasztási sáv megelőzte a tanítási idő sávját!</strong> A tanítási idő <strong>{timePct}%-a</strong> telt el, de a {limit} órás keretnek már <strong>{missPct}% ({missed} óra)</strong> elfogyott ({over} órával az időarányos szint felett).",
  "status.msgOk":
    "<strong>Időarányos sávon belül:</strong> A hiányzások aránya ({missPct}%) nem előzi meg az eltelt tanítási időt ({timePct}%). Tartalék a mai időarányos szinthez képest: <strong>{margin} óra</strong>.",
  "status.msgPredHit":
    "<strong>Előrejelzési riasztás ({limit}+ óra):</strong> A naplózott hiányzások alapján a tanév végéig várhatóan <strong>~{expected} mulasztott óra</strong> (85%-os sáv: {lower}-{upper} óra) gyűlik össze, így a {limit} órás limit elérhető!",
  "status.msgPredHitDate": " Becsült elérés dátuma: <strong>{date}</strong>.",
  "status.msgPredWarn":
    "<strong>Előrejelzési elővigyázatosság:</strong> A várható év végi érték <strong>~{expected} óra</strong>, de a felső kockázati sáv (<strong>{upper} óra</strong>) eléri a {limit} órát egy hosszabb betegséghullám esetén.",
  "status.msgPredRecentHit":
    "<strong>Előrejelzési riasztás ({limit}+ óra – közeli ütem):</strong> Az utolsó 25 tanítási nap hiányzási üteme alapján a tanév végéig várhatóan <strong>~{expected} mulasztott óra</strong> gyűlik össze, így a {limit} órás limit elérhető!",
  "status.msgPredRecentDate":
    " A közeli ütem szerint a limit várható elérésének dátuma: <strong>{date}</strong>.",
} as const;
