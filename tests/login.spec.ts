import { test, expect } from '@playwright/test';
import { freshTotp } from '../support/totp.js';

test('log in to Keel', async ({ page }) => {
  // 1. Read your private login details from .env.local.
  const account = process.env.KEEL_ACCOUNT;
  const email = process.env.KEEL_EMAIL;
  const password = process.env.KEEL_PASSWORD;
  const mfaSecret = process.env.KEEL_TOTP_SECRET;
  if (!account || !email || !password || !mfaSecret) {
    throw new Error('Fill in the four KEEL_* values in .env.local.');
  }

  // 2. Open the website.
  await page.goto('/');

  // 3. Enter your account number, email and password.
  await page.locator('#login-account').fill(account);
  await page.locator('#login-email').fill(email);
  await page.locator('#login-password').fill(password);

  // 4. Click the login button.
  await page.locator('button[type="submit"]').click();

  // 5. Complete MFA. The helper generates the same code as your authenticator.
  const mfa = page.getByRole('group', { name: 'رمز تطبيق المصادقة', exact: true });
  await expect(mfa).toBeVisible();
  const code = await freshTotp(mfaSecret);
  for (let digit = 0; digit < 6; digit++) {
    await mfa.getByRole('textbox', {
      name: 'Character ' + (digit + 1) + ' of 6', exact: true,
    }).fill(code[digit]);
  }
  // Keel submits automatically when all six digits are entered.

  // 6. Confirm that login succeeded by checking the dashboard greeting.
  await expect(page.getByRole('heading', { name: /^مرحبًا،/ })).toBeVisible();
});
