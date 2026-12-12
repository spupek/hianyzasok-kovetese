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

Then(
  "the log total should be {string}",
  async ({ page }, expectedSum: string) => {
    await expect(page.locator("#log-sum")).toContainText(expectedSum);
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
