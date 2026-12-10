import { test, expect, type Page } from '@playwright/test';
import { loginDashboard } from '../support/dashboard-login.js';

async function enterDigits(page: Page, code: string): Promise<void> {
  // The on-screen keypad avoids focus changes between individual OTP inputs.
  for (const digit of code) await page.getByRole('button', { name: digit, exact: true }).click();
}

test('log in to the cashier web gate', async ({ page: dashboard, context }) => {
  test.setTimeout(180_000);
  const deviceName = process.env.KEEL_CASHIER_DEVICE;
  const userName = process.env.KEEL_CASHIER_USER;
  const branch = process.env.KEEL_CASHIER_BRANCH;
  const manual = process.env.KEEL_CASHIER_MANUAL_PIN === '1';
  const keepOpen = process.env.KEEL_CASHIER_KEEP_OPEN === '1';
  let pin = process.env.KEEL_CASHIER_PIN;
  if (!deviceName || !userName || !branch) {
    throw new Error('Set KEEL_CASHIER_DEVICE, KEEL_CASHIER_USER and KEEL_CASHIER_BRANCH.');
  }
  if (!manual && !/^\d{5}$/.test(pin ?? '')) {
    throw new Error('Set an existing five-digit KEEL_CASHIER_PIN, or use cashier:manual.');
  }
  if (manual || keepOpen) test.setTimeout(0);

  const account = await loginDashboard(dashboard);
  await dashboard.goto('/manage/devices');
  await dashboard.getByRole('link', { name: deviceName, exact: true }).click();
  await expect(dashboard.getByRole('heading', { level: 1 })).toContainText(deviceName);
  // Opening edit loads branch names that can initially appear as a dash.
  await dashboard.getByRole('button', { name: 'تعديل الجهاز', exact: true }).click();
  const branchSelect = dashboard.getByRole('combobox', { name: 'الفرع', exact: true });
  await branchSelect.click();
  await expect(dashboard.getByRole('option', { name: branch, exact: true, selected: true })).toBeVisible();
  await branchSelect.press('Escape');
  await dashboard.getByRole('button', { name: 'إغلاق', exact: true }).click();

  // Retrieve a short-lived device code without logging or storing it.
  await dashboard.getByRole('button', { name: 'كود التفعيل', exact: true }).click();
  const activationField = dashboard.getByRole('textbox', { name: 'كود التفعيل', exact: true });
  await expect(activationField).toHaveValue(/^\d{6}$/);
  const activationCode = await activationField.inputValue();
  const cashier = await context.newPage();
  await cashier.goto('/cashier');
  await cashier.locator('#activation-account').fill(account);
  await enterDigits(cashier, activationCode);
  await expect(cashier.getByRole('heading', { name: deviceName, exact: true })).toBeVisible();
  await expect(cashier.getByText('أدخل رمز الدخول المكوّن من 5 أرقام', { exact: true })).toBeVisible();

  // Check the selected user's role and branch before using their existing PIN.
  await dashboard.goto('/manage/users');
  await dashboard.getByRole('link', { name: `عرض ${userName}`, exact: true }).click();
  await expect(dashboard.getByRole('link', { name: 'عرض الدور كاشير', exact: true })).toBeVisible();
  await expect(dashboard.getByText(branch, { exact: true })).toBeVisible();

  if (manual) {
    await dashboard.getByRole('button', { name: 'تعديل المستخدم', exact: true }).click();
    await expect(dashboard.getByRole('button', { name: 'إنشاء', exact: true })).toBeEnabled();
    await dashboard.bringToFront();
    // User creates/confirms the credential, then resumes in Playwright Inspector.
    // Deliberately do not automate the credential-changing إنشاء button.
    await dashboard.pause();
    const field = dashboard.getByRole('textbox', { name: 'رمز تسجيل الدخول', exact: true });
    pin = await field.inputValue();
    if (!/^\d{5}$/.test(pin)) throw new Error('Complete PIN creation and leave its field visible before resuming.');
  }

  await cashier.bringToFront();
  await enterDigits(cashier, pin!);
  await expect(cashier.getByRole('textbox', { name: 'Character 1 of 5', exact: true })).toBeHidden();
  await expect(cashier).toHaveURL(/\/cashier(?:[/?#]|$)/);
  // Positive check avoids treating a blank page or a redirect as successful login.
  await expect(cashier.getByText(process.env.KEEL_CASHIER_READY_TEXT || 'الطلبات', { exact: true }).first()).toBeVisible();
  if (keepOpen) await cashier.pause();
});
