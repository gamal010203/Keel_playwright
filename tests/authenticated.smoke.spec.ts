import { expect, test } from '@playwright/test';

test('authenticated dashboard smoke test', async ({ page }) => {
  const cookies = await page.context().cookies();
  const sessionCookie = cookies.find((c) => c.name.startsWith('keel-session-'));
  if (sessionCookie) {
    const sessionId = sessionCookie.name.replace('keel-session-', '');
    await page.addInitScript((id) => {
      window.sessionStorage.setItem('keel-session-context', id);
    }, sessionId);
  }
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'الملخص' })).toBeVisible();
});

