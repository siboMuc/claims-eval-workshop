import { test, expect } from '@playwright/test';

test('a case worker can open W17 from the inbox', async ({ page, request }) => {
  await request.post('/api/reset');
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Claims inbox' })).toBeVisible();
  await page.getByRole('searchbox', { name: 'Search claims' }).fill('W17');
  await page.getByRole('link', { name: /Open W17/ }).click();
  await expect(page.getByRole('heading', { name: 'Priya Nair' })).toBeVisible();
  await expect(page.getByText('Receipt received', { exact: true })).toBeVisible();
  await expect(page.getByText(/up to ₹1,500/)).toBeVisible();
});
