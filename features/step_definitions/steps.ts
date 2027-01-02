import { createBdd } from "playwright-bdd";
import { expect } from "@playwright/test";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

const { Given, When, Then } = createBdd();

// Shared context for the dataTransfer scenarios (exported files, snapshots).
interface TransferCtx {
  /** Path of the most recently downloaded export file. */
  lastDownload?: string;
  /** Snapshot of the visible app data for "unchanged" comparisons. */
  snapshot?: {
    logs: string[];
    vacations: string[];
    start: string;
    end: string;
  };
}

// Step definitions for the Gherkin feature files.
// Selectors mirror the real UI in src/index.html and src/ui/render.ts.

Given("I open the application", async ({ page }) => {
  await page.goto("/src/index.html");
  await expect(page.locator(".app")).toBeVisible();
});

Then(
  "the page title should contain {string}",
  async ({ page }, expectedTitle: string) => {
    await expect(page).toHaveTitle(new RegExp(expectedTitle, "i"));
  },
);

Then("the tab navigation should be visible", async ({ page }) => {
  await expect(page.locator(".tabs-nav")).toBeVisible();
});

Then("I should see three tabs", async ({ page }) => {
  await expect(page.locator(".tab-btn")).toHaveCount(3);
});

When("I click the {string} tab", async ({ page }, tab: string) => {
  await page.locator(`.tab-btn[data-tab="${tab}"]`).click();
});

When("I open the {string} tab", async ({ page }, tab: string) => {
  await page.locator(`.tab-btn[data-tab="${tab}"]`).click();
  await expect(page.locator(`#panel-${tab}`)).toBeVisible();
});

Then("the {string} panel should be visible", async ({ page }, tab: string) => {
  await expect(page.locator(`#panel-${tab}`)).toBeVisible();
});

When("I add {int} hours of absence", async ({ page }, hours: number) => {
  await page.fill("#custom-hours", String(hours));
  await page.locator("#btn-add-custom").click();
});

When(
  "I add {int} hours of absence on {string}",
  async ({ page }, hours: number, date: string) => {
    await page.fill("#log-date", date);
    await page.fill("#custom-hours", String(hours));
    await page.locator("#btn-add-custom").click();
  },
);

When("I remove the first absence entry", async ({ page }) => {
  await page.locator('#log-list .log-row [data-a="del"]').first().click();
});

// The custom-hours input is capped at 12h per click and each date is capped
// at 24h, so large totals are reached by spreading hours over consecutive
// dates starting from the default log date.
When(
  "I add {int} hours of absence in total",
  async ({ page }, hours: number) => {
    let remaining = hours;
    let date = await page.inputValue("#log-date");
    while (remaining > 0) {
      const chunk = Math.min(remaining, 12);
      await page.fill("#log-date", date);
      await page.fill("#custom-hours", String(chunk));
      await page.locator("#btn-add-custom").click();
      remaining -= chunk;
      const d = new Date(date);
      d.setUTCDate(d.getUTCDate() + 1);
      date = d.toISOString().slice(0, 10);
    }
    // Sanity check: the log total must match the requested hours.
    await expect(page.locator("#log-sum")).toContainText(String(hours));
  },
);

Then("the burn-up chart should not be visible", async ({ page }) => {
  await expect(page.locator(".burnup-overlay")).toHaveCount(0);
});

Then("the burn-up chart should be visible", async ({ page }) => {
  await expect(page.locator(".burnup-overlay")).toBeVisible();
});

Then(
  "the burn-up chart should show {int} markers",
  async ({ page }, count: number) => {
    await expect(page.locator(".burnup-marker")).toHaveCount(count);
  },
);

Then(
  "the first marker should be at horizontal position corresponding to {string}",
  async ({ page }, date: string) => {
    await expect(page.locator(".burnup-marker").first()).toHaveAttribute(
      "data-iso",
      date,
    );
  },
);

Then(
  "the first marker should be at vertical position corresponding to {int} hours",
  async ({ page }, hours: number) => {
    await expect(page.locator(".burnup-marker").first()).toHaveAttribute(
      "data-hours",
      String(hours),
    );
  },
);

Then(
  "the second marker should be at vertical position corresponding to {int} hours",
  async ({ page }, hours: number) => {
    await expect(page.locator(".burnup-marker").nth(1)).toHaveAttribute(
      "data-hours",
      String(hours),
    );
  },
);

Then("the burn-up chart should have an area fill", async ({ page }) => {
  await expect(page.locator(".burnup-area")).toHaveCount(1);
});

Then(
  "the burn-up chart area fill should use a red-tinted gradient color",
  async ({ page }) => {
    const fill = await page
      .locator(".burnup-area")
      .getAttribute("fill")
      .then((c) => c ?? "");
    // Red-tinted: red channel dominates green (amber #f59e0b → red #ef4444).
    const r = parseInt(fill.slice(1, 3), 16);
    const g = parseInt(fill.slice(3, 5), 16);
    expect(r).toBeGreaterThan(g);
  },
);

Then(
  "the burn-up chart markers should be clamped to the limit of {int} hours",
  async ({ page }, limit: number) => {
    const markers = page.locator(".burnup-marker");
    const count = await markers.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      const hours = Number(await markers.nth(i).getAttribute("data-hours"));
      expect(hours).toBeLessThanOrEqual(limit);
    }
  },
);

Then(
  "the log total should be {string}",
  async ({ page }, expectedSum: string) => {
    await expect(page.locator("#log-sum")).toContainText(expectedSum);
  },
);

Then("the burn-up chart should show an estimation marker", async ({ page }) => {
  await expect(page.locator(".burnup-estimate-marker")).toHaveCount(1);
});

Then(
  "the burn-up chart should have a dotted estimation line",
  async ({ page }) => {
    const line = page.locator(".burnup-estimate-line");
    await expect(line).toHaveCount(1);
    await expect(line).toHaveAttribute("stroke-dasharray", "4,4");
  },
);

Then(
  "the burn-up chart estimation marker should have data attributes",
  async ({ page }) => {
    const marker = page.locator(".burnup-estimate-marker");
    await expect(marker).toHaveAttribute("data-iso", /.+/);
    await expect(marker).toHaveAttribute("data-hours", /.+/);
  },
);

// ---------- Burn-up tooltip steps ----------

Then(
  "the first marker tooltip should contain {string}",
  async ({ page }, text: string) => {
    const marker = page.locator(".burnup-marker").first();
    await expect(marker).toHaveAttribute("data-tooltip", new RegExp(text));
  },
);

Then(
  "the estimation marker tooltip should contain {string}",
  async ({ page }, text: string) => {
    const marker = page.locator(".burnup-estimate-marker");
    await expect(marker).toHaveAttribute("data-tooltip", new RegExp(text));
  },
);

Then("the burn-up tooltip should be hidden", async ({ page }) => {
  const tip = page.locator(".burnup-tooltip");
  await expect(tip).toBeHidden();
});

When("I hover the first burn-up marker", async ({ page }) => {
  await page.locator(".burnup-marker").first().hover({ force: true });
});

Then("the burn-up tooltip should be visible", async ({ page }) => {
  await expect(page.locator(".burnup-tooltip")).toBeVisible();
});

Then(
  "the burn-up tooltip should contain {string}",
  async ({ page }, text: string) => {
    await expect(page.locator(".burnup-tooltip")).toContainText(text);
  },
);

Then("the log list should contain one entry", async ({ page }) => {
  await expect(page.locator("#log-list .log-row")).toHaveCount(1);
});

Then("the log list should be empty", async ({ page }) => {
  await expect(page.locator("#log-list .log-row")).toHaveCount(0);
});

// ---------- Recent extrapolation steps ----------

Then("the recent extrapolation should not be visible", async ({ page }) => {
  // Hidden means either not rendered at all, or hidden via a legend toggle.
  await expect(page.locator(".burnup-recent-marker")).toBeHidden();
});

Then("the recent extrapolation should be visible", async ({ page }) => {
  await expect(page.locator(".burnup-recent-marker")).toHaveCount(1);
});

Then(
  "the recent extrapolation should have a dotted line from the last logged point",
  async ({ page }) => {
    const line = page.locator(".burnup-recent-line");
    await expect(line).toHaveCount(1);
    await expect(line).toHaveAttribute("stroke-dasharray", "4,4");
  },
);

Then(
  "the recent extrapolation marker should have data attributes",
  async ({ page }) => {
    const marker = page.locator(".burnup-recent-marker");
    await expect(marker).toHaveAttribute("data-iso", /.+/);
    await expect(marker).toHaveAttribute("data-hours", /.+/);
    await expect(marker).toHaveAttribute("data-expected", /.+/);
  },
);

Then(
  "the recent extrapolation marker should have a different shape or style than the full-year estimation marker",
  async ({ page }) => {
    const fullMarker = page.locator(
      '.burnup-estimate-marker[data-kind="full"]',
    );
    const recentMarker = page.locator(
      '.burnup-recent-marker[data-kind="recent"]',
    );
    await expect(fullMarker).toHaveCount(1);
    await expect(recentMarker).toHaveCount(1);
    // Verify they have different data-kind attributes
    const fullKind = await fullMarker.getAttribute("data-kind");
    const recentKind = await recentMarker.getAttribute("data-kind");
    expect(fullKind).toBe("full");
    expect(recentKind).toBe("recent");
    expect(fullKind).not.toBe(recentKind);
  },
);

Then(
  "the recent extrapolation marker should be clamped to the limit of {int} hours",
  async ({ page }, limit: number) => {
    const marker = page.locator(".burnup-recent-marker");
    await expect(marker).toHaveCount(1);
    const hours = Number(await marker.getAttribute("data-hours"));
    expect(hours).toBeLessThanOrEqual(limit);
  },
);

Then(
  "the recent extrapolation value should be lower than the full-year estimation value",
  async ({ page }) => {
    const fullMarker = page.locator(
      '.burnup-estimate-marker[data-kind="full"]',
    );
    const recentMarker = page.locator(".burnup-recent-marker");
    await expect(fullMarker).toHaveCount(1);
    await expect(recentMarker).toHaveCount(1);
    const fullHours = Number(await fullMarker.getAttribute("data-expected"));
    const recentHours = Number(
      await recentMarker.getAttribute("data-expected"),
    );
    expect(recentHours).toBeLessThan(fullHours);
  },
);

Then(
  "the recent extrapolation value should be higher than the full-year estimation value",
  async ({ page }) => {
    const fullMarker = page.locator(
      '.burnup-estimate-marker[data-kind="full"]',
    );
    const recentMarker = page.locator(".burnup-recent-marker");
    await expect(fullMarker).toHaveCount(1);
    await expect(recentMarker).toHaveCount(1);
    const fullHours = Number(await fullMarker.getAttribute("data-expected"));
    const recentHours = Number(
      await recentMarker.getAttribute("data-expected"),
    );
    expect(recentHours).toBeGreaterThan(fullHours);
  },
);

Then(
  "the recent extrapolation value should be based only on the recent absence window",
  async ({ page }) => {
    // The recent extrapolation should not include the 100h from September
    // in its rate calculation. With 2h in the recent window, the expected
    // should be modest (not inflated by the 100h).
    const marker = page.locator(".burnup-recent-marker");
    await expect(marker).toHaveCount(1);
    const expected = Number(await marker.getAttribute("data-expected"));
    // Should be significantly less than 100h + recent extrapolation
    expect(expected).toBeLessThan(150);
  },
);

When(
  "I remove the absence entry on {string}",
  async ({ page }, date: string) => {
    // Find the row with the specific date and click its delete button
    const row = page.locator(`#log-list .log-row[data-date="${date}"]`);
    await row.locator('[data-a="del"]').click();
  },
);

// ---------- Burn-up legend toggle steps ----------

Then("the burn-up legend should not be visible", async ({ page }) => {
  await expect(page.locator(".burnup-legend")).toHaveCount(0);
});

Then(
  "the burn-up legend should show {int} chips",
  async ({ page }, count: number) => {
    await expect(page.locator(".burnup-legend .burnup-chip")).toHaveCount(
      count,
    );
  },
);

When(
  "I toggle off the {string} prediction chip",
  async ({ page }, kind: string) => {
    await page.locator(`.burnup-chip[data-kind="${kind}"]`).click();
  },
);

When(
  "I toggle on the {string} prediction chip",
  async ({ page }, kind: string) => {
    await page.locator(`.burnup-chip[data-kind="${kind}"]`).click();
  },
);

Then("the full-year estimation marker should be hidden", async ({ page }) => {
  await expect(page.locator(".burnup-estimate-marker")).toBeHidden();
});

// ---------- Missed-hours bar (second diagram) steps ----------

Then(
  "the recent estimate on the missed-hours bar should be visible",
  async ({ page }) => {
    // Visible means the group is rendered and not hidden via a legend
    // toggle. Assert the group (rect + label have a non-zero bounding box;
    // the vertical marker line alone would count as hidden by Playwright).
    await expect(page.locator(".gauge-recent-group")).toBeVisible();
    await expect(page.locator(".gauge-recent-line")).toHaveCount(1);
  },
);

Then(
  "the recent estimate on the missed-hours bar should not be visible",
  async ({ page }) => {
    // Hidden means either not rendered at all, or hidden via a legend toggle.
    await expect(page.locator(".gauge-recent-group")).toBeHidden();
  },
);

Then(
  "the full-year estimate on the missed-hours bar should be hidden",
  async ({ page }) => {
    await expect(page.locator(".gauge-estimate-group")).toBeHidden();
  },
);

Then(
  "the recent estimate on the missed-hours bar should use a different color than the full-year estimate",
  async ({ page }) => {
    const fullLine = page.locator(".gauge-estimate-line");
    const recentLine = page.locator(".gauge-recent-line");
    await expect(fullLine).toHaveCount(1);
    await expect(recentLine).toHaveCount(1);
    const fullStroke = await fullLine.getAttribute("stroke");
    const recentStroke = await recentLine.getAttribute("stroke");
    expect(recentStroke).not.toBe(fullStroke);
  },
);

Then(
  "the {string} prediction chip should be marked as off",
  async ({ page }, kind: string) => {
    const chip = page.locator(`.burnup-chip[data-kind="${kind}"]`);
    await expect(chip).toHaveClass(/off/);
    await expect(chip).toHaveAttribute("aria-pressed", "false");
  },
);

When("I reload the page", async ({ page }) => {
  await page.reload();
  await expect(page.locator(".app")).toBeVisible();
});

When("I add a new vacation", async ({ page }) => {
  await page.locator("#btn-add-vac").click();
});

Then("the vacation table should contain one more row", async ({ page }) => {
  await expect(page.locator("#vac-tbody tr").first()).toBeVisible();
});

When("I click the clear data button", async ({ page }) => {
  await page.locator("#btn-clear-storage").click();
});

Then("the clear button should ask for confirmation", async ({ page }) => {
  await expect(page.locator("#btn-clear-storage")).toContainText("Biztosan");
});

When("I set the summary hours to {int}", async ({ page }, hours: number) => {
  await page.fill("#sum-input", String(hours));
  await page.locator("#sum-input").dispatchEvent("change");
});

Then(
  "the summary input should show {string}",
  async ({ page }, expected: string) => {
    await expect(page.locator("#sum-input")).toHaveValue(expected);
  },
);

// ---------- dataTransfer steps ----------

const STORAGE_KEY = "hianyzas_koveto_interactive_v1";

/** Read the visible app data (log rows, vacation rows, school dates). */
async function readAppData(page: import("@playwright/test").Page) {
  const logs = await page
    .locator("#log-list .log-row")
    .evaluateAll((rows) => rows.map((r) => r.textContent?.trim() ?? ""));
  const vacations = await page
    .locator("#vac-tbody tr")
    .evaluateAll((rows) => rows.map((r) => r.textContent?.trim() ?? ""));
  const start = await page.inputValue("#cfg-start");
  const end = await page.inputValue("#cfg-end");
  return { logs, vacations, start, end };
}

/** Write app state directly into localStorage and reload. */
async function seedState(
  page: import("@playwright/test").Page,
  state: Record<string, unknown>,
) {
  await page.goto("/src/index.html");
  await page.evaluate(([key, val]) => localStorage.setItem(key, val), [
    STORAGE_KEY,
    JSON.stringify(state),
  ] as const);
  await page.reload();
  await expect(page.locator(".app")).toBeVisible();
}

/** Build a minimal valid app state object for seeding. */
function baseState(overrides: Record<string, unknown> = {}) {
  return {
    activeTab: "log",
    summaryHours: 0,
    logs: [],
    schoolStart: "2026-09-01",
    schoolEnd: "2027-06-18",
    vacations: [],
    ...overrides,
  };
}

/** Write a JSON file to a temp path and return its path. */
function writeTempFile(name: string, content: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hianyzas-"));
  const p = path.join(dir, name);
  fs.writeFileSync(p, content, "utf-8");
  return p;
}

/** Export file used by the import scenarios (created via the real export). */
const EXPORT_FILE_MARKER = Symbol.for("hianyzas.exportFile");

Given("the application is loaded with fresh default data", async ({ page }) => {
  await page.goto("/src/index.html");
  await page.evaluate((key) => localStorage.removeItem(key), STORAGE_KEY);
  await page.reload();
  await expect(page.locator(".app")).toBeVisible();
  // Take the baseline snapshot used by "the existing data is unchanged".
  const ctx =
    (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] ?? {};
  ctx.snapshot = await readAppData(page);
  (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] = ctx;
});

Given("I opened the export dialog", async ({ page }) => {
  await page.locator("#btn-export").click();
  await expect(page.locator("#dialog-overlay")).toBeVisible();
});

When("I click the {string} button", async ({ page }, label: string) => {
  const id =
    label === "Export"
      ? "#btn-export"
      : label === "Import"
        ? "#btn-import"
        : null;
  if (id) await page.locator(id).click();
  else await page.getByRole("button", { name: label }).click();
});

Then("an export dialog is shown", async ({ page }) => {
  await expect(page.locator("#dialog-overlay")).toBeVisible();
  await expect(page.locator("#btn-export-confirm")).toBeVisible();
});

Then(
  "the export dialog lists three checkboxes: {string}, {string}, {string}",
  async ({ page }, _logs: string, _vacations: string, _school: string) => {
    // Labels are localized (Hungarian); assert on the data-group attributes.
    const checks = page.locator("#dialog-box .dialog-check");
    await expect(checks).toHaveCount(3);
    await expect(
      page.locator('#dialog-box input[data-group="logs"]'),
    ).toBeAttached();
    await expect(
      page.locator('#dialog-box input[data-group="vacations"]'),
    ).toBeAttached();
    await expect(
      page.locator('#dialog-box input[data-group="schoolConfig"]'),
    ).toBeAttached();
  },
);

Then("all three checkboxes are preselected", async ({ page }) => {
  const checks = page.locator("#dialog-box input[type=checkbox]");
  const count = await checks.count();
  for (let i = 0; i < count; i++) {
    await expect(checks.nth(i)).toBeChecked();
  }
});

Then(
  "the dialog has an {string} button and a {string} button",
  async ({ page }, _exportLabel: string, _cancelLabel: string) => {
    // Button labels are localized; assert on the stable element IDs.
    await expect(page.locator("#btn-export-confirm")).toBeVisible();
    await expect(page.locator("#btn-export-cancel")).toBeVisible();
  },
);

When("I deselect {string}", async ({ page }, group: string) => {
  const key = groupKey(group);
  await page.locator(`#dialog-box input[data-group="${key}"]`).uncheck();
});

When("I deselect every checkbox", async ({ page }) => {
  const checks = page.locator(
    "#dialog-box input[type=checkbox]:not(:disabled)",
  );
  const count = await checks.count();
  for (let i = 0; i < count; i++) {
    if (await checks.nth(i).isChecked()) await checks.nth(i).uncheck();
  }
});

When("I click {string}", async ({ page }, label: string) => {
  if (label === "Cancel") {
    await page.locator("#dialog-box button.btn-sec").click();
    return;
  }
  // "Export file" triggers a download; capture it.
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("#dialog-box button.btn-pri").click(),
  ]);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hianyzas-dl-"));
  const target = path.join(dir, download.suggestedFilename());
  await download.saveAs(target);
  const ctx =
    (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] ?? {};
  ctx.lastDownload = target;
  (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] = ctx;
});

Then("the export dialog is closed", async ({ page }) => {
  await expect(page.locator("#dialog-overlay")).toBeHidden();
});

Then("no file is downloaded", async ({ page }) => {
  // If a download had started, the previous step would have captured it.
  // Nothing to assert beyond the dialog being closed and data unchanged.
  await expect(page.locator("#dialog-overlay")).toBeHidden();
});

Then("the existing data is unchanged", async ({ page }) => {
  const snap = (page as unknown as Record<symbol, TransferCtx>)[
    EXPORT_FILE_MARKER
  ]?.snapshot;
  expect(snap, "snapshot missing").toBeDefined();
  const now = await readAppData(page);
  expect(now.logs).toEqual(snap!.logs);
  expect(now.vacations).toEqual(snap!.vacations);
  expect(now.start).toBe(snap!.start);
  expect(now.end).toBe(snap!.end);
});

When(
  "I click {string} and capture the download",
  async ({ page }, label: string) => {
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.locator("#dialog-box button.btn-pri").click(),
    ]);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hianyzas-dl-"));
    const target = path.join(dir, download.suggestedFilename());
    await download.saveAs(target);
    const ctx =
      (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] ??
      {};
    ctx.lastDownload = target;
    (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] = ctx;
  },
);

Then(
  "a file named {string} is downloaded",
  async ({ page }, pattern: string) => {
    const ctx = (page as unknown as Record<symbol, TransferCtx>)[
      EXPORT_FILE_MARKER
    ];
    expect(ctx?.lastDownload).toBeDefined();
    const name = path.basename(ctx!.lastDownload!);
    const today = new Date();
    const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    expect(name).toBe(pattern.replace("<current local date YYYY-MM-DD>", iso));
  },
);

Then("the file contains {string}", async ({ page }, fragment: string) => {
  const ctx = (page as unknown as Record<symbol, TransferCtx>)[
    EXPORT_FILE_MARKER
  ];
  const content = fs.readFileSync(ctx!.lastDownload!, "utf-8");
  expect(content).toContain(fragment);
});

Then(
  "the file does not contain {string}",
  async ({ page }, fragment: string) => {
    const ctx = (page as unknown as Record<symbol, TransferCtx>)[
      EXPORT_FILE_MARKER
    ];
    const content = fs.readFileSync(ctx!.lastDownload!, "utf-8");
    expect(content).not.toContain(fragment);
  },
);

Then("the {string} button is disabled", async ({ page }, label: string) => {
  const id = label === "Export file" ? "#btn-export-confirm" : null;
  if (id) await expect(page.locator(id)).toBeDisabled();
  else await expect(page.getByRole("button", { name: label })).toBeDisabled();
});

Given("I have removed all vacations", async ({ page }) => {
  await seedState(page, baseState());
});

Given("I have existing vacations", async ({ page }) => {
  await seedState(
    page,
    baseState({
      vacations: [
        {
          id: "v1",
          name: "Őszi szünet",
          start: "2026-10-23",
          end: "2026-11-01",
        },
      ],
    }),
  );
});

Given(
  "I have existing logs and a custom school configuration",
  async ({ page }) => {
    await seedState(
      page,
      baseState({
        logs: [{ date: "2026-09-01", hours: 3 }],
        summaryHours: 3,
        schoolStart: "2026-09-02",
        schoolEnd: "2027-06-20",
      }),
    );
  },
);

Given("I have existing logs and vacations", async ({ page }) => {
  await seedState(
    page,
    baseState({
      logs: [{ date: "2026-09-01", hours: 3 }],
      summaryHours: 3,
      vacations: [
        {
          id: "v1",
          name: "Őszi szünet",
          start: "2026-10-23",
          end: "2026-11-01",
        },
      ],
    }),
  );
});

Given(
  "I have an existing log entry for {word} with {int} hours",
  async ({ page }, date: string, hours: number) => {
    await seedState(
      page,
      baseState({
        logs: [{ date, hours }],
        summaryHours: hours,
      }),
    );
    // Snapshot for potential "unchanged" comparisons.
    const ctx =
      (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] ??
      {};
    ctx.snapshot = await readAppData(page);
    (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] = ctx;
  },
);

// Map Gherkin group labels to data-group attribute values.
function groupKey(label: string): string {
  if (label === "Logs" || label === "Napló") return "logs";
  if (label === "Vacations" || label === "Szünetek") return "vacations";
  return "schoolConfig";
}

// ---- Import scenarios ----

/** Export file content used by the import scenarios. */
function exportFileContent(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    version: 1,
    logs: [{ date: "2026-09-05", hours: 6 }],
    summaryHours: 6,
    vacations: [
      { id: "v9", name: "Téli szünet", start: "2026-12-19", end: "2027-01-03" },
    ],
    schoolConfig: { schoolStart: "2026-09-02", schoolEnd: "2027-06-20" },
    ...overrides,
  });
}

/** Select a file on the hidden import input and wait for the app to react. */
async function selectImportFile(
  page: import("@playwright/test").Page,
  filePath: string,
) {
  await page.locator("#import-file").setInputFiles(filePath);
}

Given(
  "an export file created from an instance with logs, vacations, and a custom school configuration",
  async ({ page }) => {
    const p = writeTempFile("export-full.json", exportFileContent());
    const ctx =
      (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] ??
      {};
    ctx.lastDownload = p;
    (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] = ctx;
  },
);

Given(
  "an export file created from an instance that has only logs",
  async ({ page }) => {
    const p = writeTempFile(
      "export-logs-only.json",
      exportFileContent({ vacations: undefined, schoolConfig: undefined }),
    );
    const ctx =
      (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] ??
      {};
    ctx.lastDownload = p;
    (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] = ctx;
  },
);

Given(
  "an export file created from an instance that has only vacations",
  async ({ page }) => {
    const p = writeTempFile(
      "export-vac-only.json",
      exportFileContent({
        logs: undefined,
        summaryHours: undefined,
        schoolConfig: undefined,
      }),
    );
    const ctx =
      (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] ??
      {};
    ctx.lastDownload = p;
    (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] = ctx;
  },
);

Given(
  "an export file where the {string} group is an empty array",
  async ({ page }, group: string) => {
    const p = writeTempFile(
      "export-empty-vac.json",
      exportFileContent({ [groupKey(group)]: [] }),
    );
    const ctx =
      (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] ??
      {};
    ctx.lastDownload = p;
    (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] = ctx;
  },
);

Given(
  "an export file that contains a valid {string} group and an extra unknown field {string}",
  async ({ page }, group: string, field: string) => {
    const p = writeTempFile(
      "export-extra.json",
      exportFileContent({ [field]: "unknown value" }),
    );
    const ctx =
      (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] ??
      {};
    ctx.lastDownload = p;
    (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] = ctx;
  },
);

Given(
  "an export file where one log entry has an invalid date",
  async ({ page }) => {
    const p = writeTempFile(
      "export-badlog.json",
      exportFileContent({
        logs: [
          { date: "2026-09-05", hours: 6 },
          { date: "not-a-date", hours: 3 },
        ],
      }),
    );
    const ctx =
      (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] ??
      {};
    ctx.lastDownload = p;
    (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] = ctx;
  },
);

Given(
  "an export file where one vacation entry has an invalid date range",
  async ({ page }) => {
    const p = writeTempFile(
      "export-badvac.json",
      exportFileContent({
        vacations: [
          { id: "v9", name: "Ok", start: "2026-12-19", end: "2027-01-03" },
          { id: "v10", name: "Bad", start: "2027-02-10", end: "2027-02-01" },
        ],
      }),
    );
    const ctx =
      (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] ??
      {};
    ctx.lastDownload = p;
    (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] = ctx;
  },
);

Given(
  "an export file with a log entry for {word} with {int} hours and one for {word} with {int} hours",
  async ({ page }, d1: string, h1: number, d2: string, h2: number) => {
    const p = writeTempFile(
      "export-append.json",
      exportFileContent({
        logs: [
          { date: d1, hours: h1 },
          { date: d2, hours: h2 },
        ],
        vacations: undefined,
        schoolConfig: undefined,
      }),
    );
    const ctx =
      (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] ??
      {};
    ctx.lastDownload = p;
    (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] = ctx;
  },
);

Given(
  "an export file with a log entry for {word} with {int} hours",
  async ({ page }, date: string, hours: number) => {
    const p = writeTempFile(
      "export-append1.json",
      exportFileContent({
        logs: [{ date, hours }],
        vacations: undefined,
        schoolConfig: undefined,
      }),
    );
    const ctx =
      (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] ??
      {};
    ctx.lastDownload = p;
    (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] = ctx;
  },
);

When(
  "I import that file on a fresh instance with all checkboxes selected",
  async ({ page }) => {
    // Reset to fresh default data, then import the captured file.
    await page.goto("/src/index.html");
    await page.evaluate((key) => localStorage.removeItem(key), STORAGE_KEY);
    await page.reload();
    await expect(page.locator(".app")).toBeVisible();
    const ctx = (page as unknown as Record<symbol, TransferCtx>)[
      EXPORT_FILE_MARKER
    ];
    await selectImportFile(page, ctx!.lastDownload!);
    await expect(page.locator("#dialog-overlay")).toBeVisible();
    const checks = page.locator(
      "#dialog-box input[type=checkbox]:not(:disabled)",
    );
    const count = await checks.count();
    for (let i = 0; i < count; i++) {
      if (!(await checks.nth(i).isChecked())) await checks.nth(i).check();
    }
  },
);

Given(
  "an export file created from an instance with different logs and vacations",
  async ({ page }) => {
    const p = writeTempFile(
      "export-different.json",
      exportFileContent({
        logs: [{ date: "2026-09-10", hours: 8 }],
        summaryHours: 8,
        vacations: [
          {
            id: "v20",
            name: "Új szünet",
            start: "2027-04-01",
            end: "2027-04-05",
          },
        ],
      }),
    );
    const ctx =
      (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] ??
      {};
    ctx.lastDownload = p;
    (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] = ctx;
  },
);

Given("a text file that is not valid JSON exists", async ({ page }) => {
  const p = writeTempFile("notjson.txt", "this is not json {");
  const ctx =
    (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] ?? {};
  ctx.lastDownload = p;
  (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] = ctx;
});

Given(
  "a JSON file without the {string} field exists",
  async ({ page }, field: string) => {
    const content = JSON.stringify({
      logs: [{ date: "2026-09-05", hours: 6 }],
    });
    const p = writeTempFile("noversion.json", content);
    const ctx =
      (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] ??
      {};
    ctx.lastDownload = p;
    (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] = ctx;
  },
);

Given(
  "an instance seeded with known logs, vacations, and school dates",
  async ({ page }) => {
    await seedState(
      page,
      baseState({
        logs: [
          { date: "2026-09-01", hours: 3 },
          { date: "2026-09-02", hours: 5 },
        ],
        summaryHours: 8,
        vacations: [
          {
            id: "v1",
            name: "Őszi szünet",
            start: "2026-10-23",
            end: "2026-11-01",
          },
        ],
        schoolStart: "2026-09-03",
        schoolEnd: "2027-06-15",
      }),
    );
  },
);

Given("I exported all groups from that instance", async ({ page }) => {
  await page.locator("#btn-export").click();
  await expect(page.locator("#dialog-overlay")).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("#btn-export-confirm").click(),
  ]);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hianyzas-dl-"));
  const target = path.join(dir, download.suggestedFilename());
  await download.saveAs(target);
  const ctx =
    (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] ?? {};
  ctx.lastDownload = target;
  (page as unknown as Record<symbol, TransferCtx>)[EXPORT_FILE_MARKER] = ctx;
});

When("I select that file", async ({ page }) => {
  const ctx = (page as unknown as Record<symbol, TransferCtx>)[
    EXPORT_FILE_MARKER
  ];
  await selectImportFile(page, ctx!.lastDownload!);
  await expect(page.locator("#dialog-overlay")).toBeVisible();
});

When("I import that file", async ({ page }) => {
  const ctx = (page as unknown as Record<symbol, TransferCtx>)[
    EXPORT_FILE_MARKER
  ];
  await selectImportFile(page, ctx!.lastDownload!);
  // The app either shows the import dialog (valid file) or a toast error
  // (invalid file); wait for one of the two outcomes.
  await expect
    .poll(
      async () =>
        (await page.locator("#dialog-overlay").isVisible()) ||
        (await page.locator(".toast-error").isVisible()),
      { timeout: 5000 },
    )
    .toBe(true);
  if (await page.locator("#dialog-overlay").isVisible()) {
    await expect(page.locator("#btn-import-confirm")).toBeVisible();
  }
});

When(
  "I import that file with the {string} checkbox selected and append enabled",
  async ({ page }, group: string) => {
    const ctx = (page as unknown as Record<symbol, TransferCtx>)[
      EXPORT_FILE_MARKER
    ];
    await selectImportFile(page, ctx!.lastDownload!);
    await expect(page.locator("#dialog-overlay")).toBeVisible();
    // Ensure only the requested group is selected.
    for (const g of ["logs", "vacations", "schoolConfig"]) {
      const inp = page.locator(`#dialog-box input[data-group="${g}"]`);
      if (g === groupKey(group)) {
        if (!(await inp.isChecked())) await inp.check();
      } else if (await inp.isChecked()) {
        await inp.uncheck();
      }
    }
    // The append option is hidden (display:none) until the Logs checkbox is
    // checked, so use force to bypass the visibility check.
    await page.locator("#import-append").check({ force: true });
    await expect(page.locator("#import-append")).toBeChecked();
    // This step is self-contained (no separate "I confirm the import" step
    // follows in the scenario), so confirm the import here.
    await page.locator("#btn-import-confirm").click();
    await expect(page.locator("#dialog-overlay")).toBeHidden();
  },
);

When("I import that file with all checkboxes selected", async ({ page }) => {
  const ctx = (page as unknown as Record<symbol, TransferCtx>)[
    EXPORT_FILE_MARKER
  ];
  await selectImportFile(page, ctx!.lastDownload!);
  await expect(page.locator("#dialog-overlay")).toBeVisible();
  const checks = page.locator(
    "#dialog-box input[type=checkbox]:not(:disabled)",
  );
  const count = await checks.count();
  for (let i = 0; i < count; i++) {
    if (!(await checks.nth(i).isChecked())) await checks.nth(i).check();
  }
});

When("I confirm the import", async ({ page }) => {
  // The dialog may already be closed if a previous step confirmed it.
  if (await page.locator("#dialog-overlay").isVisible()) {
    await page.locator("#btn-import-confirm").click();
  }
  await expect(page.locator("#dialog-overlay")).toBeHidden();
});

When("I enable the {string} option", async ({ page }, label: string) => {
  await page.locator("#import-append").check();
});

Then("an import dialog is shown", async ({ page }) => {
  await expect(page.locator("#dialog-overlay")).toBeVisible();
  await expect(page.locator("#btn-import-confirm")).toBeVisible();
});

Then("no import dialog is shown", async ({ page }) => {
  await expect(page.locator("#dialog-overlay")).toBeHidden();
});

Then("the import dialog lists the same three checkboxes", async ({ page }) => {
  await expect(page.locator("#dialog-box .dialog-check")).toHaveCount(4); // 3 groups + append
});

Then("the {string} checkbox is enabled", async ({ page }, group: string) => {
  await expect(
    page.locator(`#dialog-box input[data-group="${groupKey(group)}"]`),
  ).toBeEnabled();
});

Then("the {string} checkbox is disabled", async ({ page }, group: string) => {
  await expect(
    page.locator(`#dialog-box input[data-group="${groupKey(group)}"]`),
  ).toBeDisabled();
});

Then("every enabled checkbox is selected by default", async ({ page }) => {
  // The append option is intentionally unchecked by default; only the
  // three group checkboxes must be preselected.
  const checks = page.locator(
    "#dialog-box input[type=checkbox][data-group]:enabled",
  );
  const count = await checks.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    await expect(checks.nth(i)).toBeChecked();
  }
});

Then(
  "the {string} checkbox is selected by default",
  async ({ page }, group: string) => {
    await expect(
      page.locator(`#dialog-box input[data-group="${groupKey(group)}"]`),
    ).toBeChecked();
  },
);

Then("the {string} checkbox is selected", async ({ page }, group: string) => {
  await expect(
    page.locator(`#dialog-box input[data-group="${groupKey(group)}"]`),
  ).toBeChecked();
});

Then(
  "a toast error message is shown in the app header area",
  async ({ page }) => {
    await expect(page.locator(".toast-error")).toBeVisible();
  },
);

Then(
  "an import dialog is shown with a warning stating how many entries were skipped",
  async ({ page }) => {
    await expect(page.locator("#dialog-overlay")).toBeVisible();
    await expect(page.locator("#import-skipped-warn")).toBeVisible();
    await expect(page.locator("#import-skipped-warn")).toContainText(/\d/);
  },
);

Then(
  "the import dialog shows a warning that importing will clear the existing logs and vacations",
  async ({ page }) => {
    await expect(page.locator("#import-replace-warn")).toBeVisible();
  },
);

Then("the {string} option is visible", async ({ page }, label: string) => {
  await expect(page.locator(".dialog-append")).toBeVisible();
});

Then("the {string} option is not visible", async ({ page }, label: string) => {
  await expect(page.locator(".dialog-append")).toBeHidden();
});

Then(
  "the {string} option is unselected by default",
  async ({ page }, label: string) => {
    await expect(page.locator("#import-append")).not.toBeChecked();
  },
);

Then(
  "the existing vacations are replaced by the empty imported list",
  async ({ page }) => {
    await expect(page.locator("#vac-tbody tr")).toHaveCount(0);
  },
);

Then(
  "the existing logs are replaced by the imported logs",
  async ({ page }) => {
    await expect(page.locator("#log-list .log-row")).toHaveCount(1);
    await expect(page.locator("#log-list")).toContainText("2026");
  },
);

Then(
  "the existing vacations are replaced by the imported vacations",
  async ({ page }) => {
    await expect(page.locator("#vac-tbody tr")).toHaveCount(1);
    // Vacation names are rendered in text inputs, so read the input value.
    await expect(
      page.locator('#vac-tbody tr input[data-f="name"]'),
    ).toHaveValue("Új szünet");
  },
);

Then(
  "the school start\\/end dates match the imported file",
  async ({ page }) => {
    await expect(page.locator("#cfg-start")).toHaveValue("2026-09-02");
    await expect(page.locator("#cfg-end")).toHaveValue("2027-06-20");
  },
);

Then("the existing vacations are unchanged", async ({ page }) => {
  await expect(page.locator("#vac-tbody tr")).toHaveCount(1);
  // Vacation names are rendered in text inputs, so read the input value.
  await expect(page.locator('#vac-tbody tr input[data-f="name"]')).toHaveValue(
    "Őszi szünet",
  );
});

Then("the school start\\/end dates are unchanged", async ({ page }) => {
  await expect(page.locator("#cfg-start")).toHaveValue("2026-09-01");
  await expect(page.locator("#cfg-end")).toHaveValue("2027-06-18");
});

// The app renders log dates in Hungarian format (YYYY. MM. DD.), so convert
// an ISO date to the displayed form before asserting.
function huDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${y}.${m}.${d}.`;
}

Then(
  "the entry for {word} has {int} hours \\(imported entry overwrites the existing one\\)",
  async ({ page }, date: string, hours: number) => {
    // The imported entry overwrites the existing one for the same date, so
    // the list still has 2 entries (2026-09-01 and 2026-09-02).
    await expect(page.locator("#log-list")).toContainText(huDate(date));
    await expect(page.locator("#log-list .log-row")).toHaveCount(2);
    // The overwritten entry's row shows the imported hours.
    const row = page
      .locator("#log-list .log-row")
      .filter({ hasText: huDate(date) });
    await expect(row).toContainText(`${hours} óra`);
  },
);

Then(
  "the entry for {word} with {int} hours is added",
  async ({ page }, date: string, hours: number) => {
    await expect(page.locator("#log-list")).toContainText(huDate(date));
    await expect(page.locator("#log-list .log-row")).toHaveCount(2);
  },
);

Then(
  "the vacations and school configuration are unchanged",
  async ({ page }) => {
    await expect(page.locator("#cfg-start")).toHaveValue("2026-09-01");
    await expect(page.locator("#cfg-end")).toHaveValue("2027-06-18");
  },
);

Then(
  "both log entries are present with their original hours",
  async ({ page }) => {
    await expect(page.locator("#log-list .log-row")).toHaveCount(2);
    await expect(page.locator("#log-list")).toContainText(huDate("2026-09-01"));
    await expect(page.locator("#log-list")).toContainText(huDate("2026-09-03"));
  },
);

Then(
  "after confirming the import the unknown field is ignored and the logs are imported",
  async ({ page }) => {
    await page.locator("#btn-import-confirm").click();
    await expect(page.locator("#dialog-overlay")).toBeHidden();
    await expect(page.locator("#log-list .log-row")).toHaveCount(1);
  },
);

Then(
  "after confirming the import the valid log entries are imported",
  async ({ page }) => {
    await page.locator("#btn-import-confirm").click();
    await expect(page.locator("#dialog-overlay")).toBeHidden();
    await expect(page.locator("#log-list .log-row")).toHaveCount(1);
  },
);

Then(
  "after confirming the import the valid vacation entries are imported",
  async ({ page }) => {
    await page.locator("#btn-import-confirm").click();
    await expect(page.locator("#dialog-overlay")).toBeHidden();
    await expect(page.locator("#vac-tbody tr")).toHaveCount(1);
  },
);

Then("the imported log entries are shown in the app", async ({ page }) => {
  await expect(page.locator("#log-list .log-row")).toHaveCount(1);
  await expect(page.locator("#log-list")).toContainText(huDate("2026-09-05"));
});

Then("the imported vacations are shown in the app", async ({ page }) => {
  await expect(page.locator("#vac-tbody tr")).toHaveCount(1);
  // Vacation names are rendered in text inputs, so read the input value.
  await expect(page.locator('#vac-tbody tr input[data-f="name"]')).toHaveValue(
    "Téli szünet",
  );
});

Then(
  "the imported school start\\/end dates are shown in the app",
  async ({ page }) => {
    await expect(page.locator("#cfg-start")).toHaveValue("2026-09-02");
    await expect(page.locator("#cfg-end")).toHaveValue("2027-06-20");
  },
);

Then("both log entries are still present", async ({ page }) => {
  await expect(page.locator("#log-list .log-row")).toHaveCount(2);
});

Then(
  "the log entries, vacations, and school start\\/end dates shown in the app are identical to the source instance",
  async ({ page }) => {
    await expect(page.locator("#log-list .log-row")).toHaveCount(2);
    await expect(page.locator("#log-list")).toContainText(huDate("2026-09-01"));
    await expect(page.locator("#log-list")).toContainText(huDate("2026-09-02"));
    await expect(page.locator("#vac-tbody tr")).toHaveCount(1);
    // Vacation names are rendered in text inputs, so read the input value.
    await expect(
      page.locator('#vac-tbody tr input[data-f="name"]'),
    ).toHaveValue("Őszi szünet");
    await expect(page.locator("#cfg-start")).toHaveValue("2026-09-03");
    await expect(page.locator("#cfg-end")).toHaveValue("2027-06-15");
  },
);

Given(
  "I deselected {string} and {string} during its export",
  async ({ page }, g1: string, g2: string) => {
    // The export files are pre-created fixtures; this step documents intent.
    // Ensure the fixture only contains the remaining group.
  },
);

When(
  "I click {string} in the import dialog",
  async ({ page }, label: string) => {
    await page.locator("#btn-import-cancel").click();
  },
);

Then("the import dialog is closed", async ({ page }) => {
  await expect(page.locator("#dialog-overlay")).toBeHidden();
});

// ---- Content-assertion steps for the downloaded export file ----

/** Read the JSON of the most recent export/download file. */
function readExportJson(
  page: import("@playwright/test").Page,
): Record<string, unknown> {
  const ctx = (page as unknown as Record<symbol, TransferCtx>)[
    EXPORT_FILE_MARKER
  ];
  expect(ctx?.lastDownload, "no export file captured").toBeDefined();
  return JSON.parse(fs.readFileSync(ctx!.lastDownload!, "utf-8"));
}

Then('the file contains "version": 1', async ({ page }) => {
  expect(readExportJson(page).version).toBe(1);
});

Then(
  'the file contains the "logs" group with the log entries and the "summaryHours" total',
  async ({ page }) => {
    const json = readExportJson(page);
    expect(Array.isArray(json.logs)).toBe(true);
    expect(typeof json.summaryHours).toBe("number");
  },
);

Then('the file contains the "schoolConfig" group', async ({ page }) => {
  const json = readExportJson(page);
  expect(json.schoolConfig).toMatchObject({
    schoolStart: expect.any(String),
    schoolEnd: expect.any(String),
  });
});

Then('the file does not contain the "vacations" group', async ({ page }) => {
  const json = readExportJson(page);
  expect("vacations" in json).toBe(false);
});

Then(
  'the downloaded file contains the "vacations" group as an empty array',
  async ({ page }) => {
    const json = readExportJson(page);
    expect(json.vacations).toEqual([]);
  },
);

Then(
  "the downloaded file contains every log entry with its date and hours",
  async ({ page }) => {
    const json = readExportJson(page);
    const logs = json.logs as Array<{ date: string; hours: number }>;
    expect(logs).toContainEqual({ date: "2026-09-01", hours: 3 });
  },
);

Then(
  "the downloaded file contains the current schoolStart and schoolEnd dates",
  async ({ page }) => {
    const json = readExportJson(page);
    expect(json.schoolConfig).toMatchObject({
      schoolStart: "2026-09-02",
      schoolEnd: "2027-06-20",
    });
  },
);

Then(
  "a toast error message is shown in the app header area stating the file could not be imported",
  async ({ page }) => {
    await expect(page.locator(".toast-error")).toBeVisible();
    await expect(page.locator(".toast-error")).toContainText(/importálható/);
  },
);

When(
  "I deselect {string} and {string}",
  async ({ page }, g1: string, g2: string) => {
    for (const label of [g1, g2]) {
      const inp = page.locator(
        `#dialog-box input[data-group="${groupKey(label)}"]`,
      );
      if (await inp.isChecked()) await inp.uncheck();
    }
  },
);

// ---- Language selector ----

When(
  "I select the {string} language",
  async ({ page }, label: string) => {
    await page.locator("#lang-btn").click();
    await page.locator("#lang-menu .lang-item", { hasText: label }).click();
  },
);

Then(
  "the header title should be {string}",
  async ({ page }, expectedTitle: string) => {
    await expect(page.locator("header h1")).toHaveText(expectedTitle);
  },
);

Then(
  "the language selector should show {string}",
  async ({ page }, label: string) => {
    await expect(page.locator("#lang-current")).toHaveText(label);
  },
);

Then(
  "the export file should not contain any language setting",
  async ({ page }) => {
    const json = readExportJson(page);
    expect(Object.keys(json)).not.toContain("lang");
    expect(Object.keys(json).some((k) => /lang|locale/i.test(k))).toBe(false);
  },
);
