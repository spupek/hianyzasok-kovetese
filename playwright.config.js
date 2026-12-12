import { defineConfig } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";

const testDir = defineBddConfig({
  features: "features/**/*.feature",
  steps: "features/step_definitions/**/*.ts",
  outputDir: ".features-gen",
});

export default defineConfig({
  testDir,
  // Playwright transpiles TypeScript test files natively
  use: {
    baseURL: "http://localhost:8080",
    // The devcontainer has no X display, so the browser must stay headless.
    // UI mode still shows the application via DOM snapshots/traces in the
    // Actions tab. Set HEADLESS=0 only where a display exists (or under Xvfb).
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
