import { defineConfig } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";

const testDir = defineBddConfig({
  features: "features/**/*.feature",
  steps: "features/step_definitions/**/*.ts",
  outputDir: ".features-gen",
});

export default defineConfig({
  testDir,
  // In CI the HTML report is uploaded as an artifact on failure, and the
  // github reporter surfaces failures directly on the run summary.
  reporter: process.env.CI
    ? [["list"], ["github"], ["html", { open: "never" }]]
    : [["list"]],
  // Playwright transpiles TypeScript test files natively
  use: {
    baseURL: "http://localhost:8080",
    // Pin the browser locale so the first-visit language auto-detection is
    // deterministic (existing scenarios assert Hungarian UI text).
    locale: "hu-HU",
    // The devcontainer has no X display, so the browser must stay headless.
    // UI mode still shows the application via DOM snapshots/traces in the
    // Actions tab. Set HEADLESS=0 only where a display exists (or under Xvfb):
    //   (Xvfb :99 -screen 0 1280x720x24 >/tmp/xvfb.log 2>&1 &)
    //   DISPLAY=:99 HEADLESS=0 npm run test:ui
    // With HEADLESS=0 the UI mode "Pixels" tab shows the real browser.
    headless: process.env.HEADLESS !== "0",
    // Slow down each action so steps are easy to follow when watching
    ...(process.env.SLOWMO
      ? { launchOptions: { slowMo: Number(process.env.SLOWMO) } }
      : {}),
  },
  webServer: {
    command: "npx http-server . -p 8080 -c-1",
    port: 8080,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    {
      name: "smoke",
      grep: /@smoke/,
    },
    {
      name: "functional",
    },
  ],
});
