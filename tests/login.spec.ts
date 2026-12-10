import { test } from '@playwright/test';
import { loginDashboard } from '../support/dashboard-login.js';

test('log in to Keel', async ({ page }) => {
  // Exercise the same login gate used by the cashier flow.
  await loginDashboard(page);
});
