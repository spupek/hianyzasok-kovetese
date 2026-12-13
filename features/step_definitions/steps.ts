import { createBdd } from "playwright-bdd";
import { expect } from "@playwright/test";

const { Given, When, Then } = createBdd();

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

Then("the log list should contain one entry", async ({ page }) => {
  await expect(page.locator("#log-list .log-row")).toHaveCount(1);
});

Then("the log list should be empty", async ({ page }) => {
  await expect(page.locator("#log-list .log-row")).toHaveCount(0);
});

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
