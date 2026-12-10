import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Load private credentials without putting them in the test file.
const envFile = fileURLToPath(new URL('./.env.local', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

export default defineConfig({
  testDir: './tests',
  testMatch: ['login.spec.ts', 'cashier-login.spec.ts', 'login-validation.spec.ts'],
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  // Keep passwords and MFA codes out of test reports.
  reporter: [['./support/safe-reporter.ts']],
  use: {
    baseURL: process.env.BASE_URL || 'https://keel.almohtawa.net/',
    browserName: 'chromium',
    channel: process.env.BROWSER_CHANNEL || undefined,
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    trace: 'off',
    screenshot: 'off',
    video: 'off',
  },
});
