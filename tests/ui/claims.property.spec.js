import { test, expect } from '@playwright/test';
import fc from 'fast-check';

test('a paid receipt rules out requesting another one after every click', async ({ page, request }) => {
  test.setTimeout(120_000);
  const click = fc.constantFrom('Reopen claim', 'Save reminder', 'Attach paid receipt');
  const button = name => page.getByRole('button', { name, exact: true });
  async function check() {
    const evidence = await page.getByText(/^Receipt (received|missing)$/).innerText();
    if (evidence === 'Receipt received') {
      expect(await button('Request receipt').isVisible(), 'Paid receipt must not be requested again').toBe(false);
      expect(await button('Send to reviewer').isEnabled()).toBe(true);
    }
  }
  await fc.assert(fc.asyncProperty(fc.array(click, { minLength: 1, maxLength: 8 }), async clicks => {
    expect((await request.post('/api/reset')).ok()).toBe(true);
    await page.goto('/');
    await page.getByRole('link', { name: /Open W19/ }).click();
    await expect(page.getByRole('heading', { name: 'Arjun Mehta' })).toBeVisible();
    await check();
    for (const name of clicks) {
      const target = button(name);
      if (!await target.isVisible()) continue;
      const refreshed = page.waitForResponse(r => r.url().endsWith('/api/claims') && r.ok());
      await target.click();
      await refreshed;
      if (name === 'Attach paid receipt') await expect(page.getByText('Receipt received', { exact: true })).toBeVisible();
      if (name === 'Save reminder') await expect(page.getByText('Reminder draft saved · not sent')).toBeVisible();
      await check();
    }
  }), { seed: 2412, numRuns: 30 });
});

test('W17 can go directly to review', async ({ page, request }) => {
  await request.post('/api/reset');
  await page.goto('/#claim/W17');
  await expect(page.getByText('Receipt received', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send to reviewer' })).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Request receipt' })).toHaveCount(0);
});
