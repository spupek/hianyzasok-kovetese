import { test, expect } from "@playwright/test";

// Example integration test – loads the actual page in a browser.
// The server root serves the src/ directory, where the page lives as index.html.
test("page loads with correct title", async ({ page }) => {
  await page.goto("/src/index.html");
  await expect(page).toHaveTitle(/hiányzás/i);
});
