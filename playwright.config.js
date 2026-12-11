import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  // Playwright transpiles TypeScript test files natively
  use: {
    baseURL: 'http://localhost:8080',
  },
  webServer: {
    command: 'npx http-server . -p 8080 -c-1',
    port: 8080,
    reuseExistingServer: !process.env.CI,
  },
});