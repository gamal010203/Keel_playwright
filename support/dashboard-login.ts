import { expect, type Page } from '@playwright/test';
import { freshTotp } from './totp.js';

export async function loginDashboard(page: Page): Promise<string> {
  const { KEEL_ACCOUNT: account, KEEL_EMAIL: email, KEEL_PASSWORD: password,
    KEEL_TOTP_SECRET: secret } = process.env;
  if (!account || !email || !password || !secret) {
    throw new Error('Set the four dashboard KEEL_* credentials in .env.local.');
  }
  await page.goto('/');
  await page.locator('#login-account').fill(account);
  await page.locator('#login-email').fill(email);
  await page.locator('#login-password').fill(password);
  await page.locator('button[type="submit"]').click();
  const mfa = page.getByRole('group', { name: 'رمز تطبيق المصادقة', exact: true });
  await expect(mfa).toBeVisible();
  const code = await freshTotp(secret);
  for (let i = 0; i < code.length; i++) {
    await mfa.getByRole('textbox', { name: `Character ${i + 1} of 6`, exact: true }).fill(code[i]);
  }
  await expect(page.getByRole('heading', { name: /^مرحبًا،/ })).toBeVisible();
  return account;
}
