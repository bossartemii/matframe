import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30000,
  fullyParallel: true,
  reporter: process.env.CI ? 'github' : 'list',
  globalSetup: './tests/global-setup.mjs',
  use: {
    baseURL: 'http://localhost:4173',
    // Optional local overrides: CHROME_PATH=/path/to/chrome CHROME_ARGS="--no-proxy-server"
    launchOptions: {
      ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
      args: process.env.CHROME_ARGS ? process.env.CHROME_ARGS.split(' ') : []
    }
  },
  webServer: {
    command: 'node tests/server.mjs',
    url: 'http://127.0.0.1:4173/package.json',
    reuseExistingServer: !process.env.CI
  }
});
