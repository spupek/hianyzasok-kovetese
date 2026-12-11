import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Unit tests only; integration tests run via Playwright
    include: ["src/**/*.test.ts", "src/**/*.spec.ts"],
    environment: "jsdom",
  },
});
