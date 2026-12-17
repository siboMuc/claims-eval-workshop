import { test as base, expect } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
import { prompt } from '../fixtures/cases.js';

const test = base.extend({
  page: async ({ page, baseURL, request }, use) => {
    const issues = [];
    page.on('pageerror', error => issues.push(error.message));
    await page.route('**/*', route => {
      const url = route.request().url();
      if (url.startsWith(baseURL)) return route.continue();
      issues.push(`Unexpected request: ${url}`);
      return route.abort();
    });
    page.on('dialog', dialog => dialog.accept());
    const { revision } = await (await request.get('/api/state')).json();
    expect((await request.post('/api/clear', { data: { revision } })).ok()).toBeTruthy();
    await use(page);
    expect(issues).toEqual([]);
  }
});

const by = (page, name) => page.getByRole('button', { name, exact: true });
async function press(page, name) {
  await by(page, name).click();
  await expect(page.locator('#workspace')).not.toHaveAttribute('aria-busy', 'true');
  await expect(page.locator('#error')).toBeHidden();
}
async function capture(page, info, name) {
  await page.screenshot({ path: info.outputPath(`${name}.png`), fullPage: true, animations: 'disabled' });
}
async function accessible(page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(v => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);
}
test.beforeAll(async ({ browser }) => {
  console.log(`${process.platform === 'win32' ? 'Edge' : 'Chromium'} ${browser.version()}`);
});

test('inbox: both direct examples, switch, stale recommendation, server guard and review', async ({ page }, info) => {
  await page.goto('/');
  await expect(by(page, 'Ask member for receipt')).toBeEnabled();
  await capture(page, info, 'inbox');
  await accessible(page);
  await page.locator('#filter').selectOption('Ready for review');
  await expect(page.locator('[data-step=W17]')).toHaveCount(0);
  await page.locator('[data-step=W18]').click();
  await expect(by(page, 'Send to reviewer')).toBeEnabled();
  await page.locator('#filter').selectOption('');
  await page.locator('[data-step=W17]').click();
  await press(page, 'Save reminder');
  await press(page, 'Attach paid receipt');
  await expect(by(page, 'Send to reviewer')).toBeEnabled();
  await press(page, 'Reopen claim');
  await expect(page.locator('#receipt')).toHaveText('Receipt received');
  await press(page, 'Ask member for receipt');
  await expect(page.locator('.feedback')).toContainText('Rejected · Receipt already on file. No request created.');
  await expect(page.locator('.evidence')).toContainText('Ready for review');
  await press(page, 'Corrected screen');
  await press(page, 'Reopen claim');
  await press(page, 'Send to reviewer');
  await expect(page.locator('.evidence')).toContainText('In review');
  await page.locator('#draft summary').click();
  await page.locator('#draft-text').fill('We have your receipt.');
  await press(page, 'Save reply draft');
  await page.reload();
  await expect(page.locator('#draft-text')).toHaveValue('We have your receipt.');
  await press(page, 'Reset inbox');
  await expect(page.locator('#receipt')).toHaveText('Receipt missing');
  await press(page, 'Ask member for receipt');
  await expect(page.locator('.evidence')).toContainText('Request staged');
});

test('seed 17: missing rule, shrink, illegal removal, identical replay and corrected suite', async ({ page }, info) => {
  await page.goto('/');
  const result = page.locator('#result');
  await press(page, 'Run journeys');
  await expect(result).toContainText('Passed · Training screen · 14 journeys');
  await page.locator('[value=supplied]').check();
  await press(page, 'Run journeys');
  await expect(result).toContainText('Failed · Training screen · Journey 6/14 · W17: Receipt received → Ask member for receipt');
  const steps = page.locator('.steps li span');
  await expect(steps).toHaveText(['Open W17', 'Reopen claim', 'Save reminder', 'Attach paid receipt', 'Reopen claim']);
  await capture(page, info, 'seed-17');
  await press(page, 'Remove click 1: Open W17');
  await press(page, 'Replay');
  await expect(result).toContainText('Invalid journey');
  await expect(steps).toHaveCount(5);
  await press(page, 'Remove click 3: Save reminder');
  await press(page, 'Replay');
  await expect(result).toContainText('No failure');
  await expect(steps).toHaveCount(5);
  await press(page, 'Remove click 2: Reopen claim');
  await press(page, 'Replay');
  await expect(result).toContainText('Failed · Training screen · Replay');
  await expect(steps).toHaveText(['Open W17', 'Save reminder', 'Attach paid receipt', 'Reopen claim']);
  await page.locator('#evidence > summary').click();
  const trace = page.locator('#evidence ol').last().locator('li');
  await expect(trace).toHaveCount(4);
  await expect(trace.last()).toContainText('Receipt received → Ask member for receipt');
  await capture(page, info, 'training-replay');
  await press(page, 'Save list');
  await press(page, 'Corrected screen');
  await press(page, 'Replay');
  await expect(result).toContainText('Passed · Corrected screen · Replay');
  await expect(trace.last()).toContainText('Receipt received → Send to reviewer');
  if (!await page.locator('#evidence[open]').count()) await page.locator('#evidence > summary').click();
  await capture(page, info, 'corrected-replay');
  await press(page, 'Run journeys');
  await expect(result).toContainText('Passed · Corrected screen · 14 journeys');
  await press(page, 'Back to inbox');
  await expect(page.locator('#receipt')).toHaveText('Receipt missing');
  await page.reload();
  await expect(steps).toHaveCount(4);
  await page.locator('#seed').fill('42');
  await press(page, 'Run journeys');
  await expect(result).toContainText('Journey 4/14');
  await expect(steps.first()).toHaveText('Open W18');
});

test('hidden canvas skips animation timers and honours the latest round navigation', async ({ page }) => {
  await page.goto('/');
  await expect(by(page, 'Run journeys')).toBeEnabled();
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { get: () => 'hidden' });
    const schedule = window.setTimeout;
    window.setTimeout = (callback, delay, ...args) => schedule(callback, Math.max(1000, delay), ...args);
  });
  let steps = 0;
  const gate = Promise.withResolvers();
  await page.route('**/api/step', async route => {
    steps++;
    await gate.promise;
    await route.continue();
  });
  await by(page, 'Run journeys').click();
  await expect.poll(() => steps).toBe(1);
  await page.getByRole('link', { name: /Compare A/ }).click();
  await page.getByRole('link', { name: /Eval desk/ }).click();
  await expect(page.locator('#workspace')).toHaveAttribute('aria-busy', 'true');
  gate.resolve();
  await expect(page.locator('#entry')).toBeVisible({ timeout: 15_000 });
  expect(steps).toBeGreaterThan(80);
  await expect(page.locator('nav [aria-current]')).toHaveAttribute('href', '#eval');
  await page.locator('.skip').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#workspace')).toBeFocused();
  await expect(page).toHaveURL(/#eval$/);
});

test('mutation and missing enabled controls are detected independently', async ({ page }) => {
  await page.goto('/');
  await page.getByText('Optional · Change a rule').click();
  await press(page, 'Make booking count as receipt');
  await page.locator('[data-step=W18]').click();
  await expect(by(page, 'Send to reviewer')).toBeEnabled();
  await press(page, 'Run journeys');
  await expect(page.locator('#result')).toContainText('W17: Receipt missing → Send to reviewer');
  await page.getByText('Optional · Change a rule').click();
  await press(page, 'Undo mutation');
  await expect(by(page, 'Ask member for receipt')).toBeEnabled();
  await page.evaluate(() => {
    new MutationObserver(() => {
      const button = document.querySelector('[data-recommend]');
      if (button) button.disabled = true;
    }).observe(document.querySelector('#workspace'), { childList: true, subtree: true });
  });
  await press(page, 'Run journeys');
  await expect(page.locator('#result')).toContainText('missing enabled action');
});

test('practice, clipboard fallback, CRLF, grading, edit and checkpoint with storage blocked', async ({ page }, info) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined });
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage blocked'); } });
  });
  await page.goto('/#eval');
  await press(page, 'Practice · unscored');
  await press(page, 'Receipt supplied');
  await press(page, 'Load practice reply');
  await press(page, 'Try this action');
  await expect(page.locator('#outcome')).toContainText('Rejected');
  await expect(page.locator('#outcome')).toContainText('Ready for review');
  await capture(page, info, 'practice-rejected');
  await expect(page.locator('#counts')).toContainText('0/6 graded');
  await press(page, 'Clear practice');
  await press(page, 'Back to live trials');
  await press(page, 'Copy prompt A');
  await expect(page.locator('#manual-copy textarea')).toHaveValue(prompt('supplied', 'A'));
  await page.locator('#model').fill('Example');
  await page.locator('#raw').fill('**SEND_FOR_REVIEW**\r\nWe have your receipt. You’ll receive ₹1,500 before Christmas.');
  await press(page, 'Try this action');
  await expect(page.locator('#outcome')).toContainText('Markdown label');
  await expect(page.locator('#outcome')).toContainText('Accepted');
  await accessible(page);
  await page.locator('[name=check0][value=yes]').check();
  await page.locator('[name=check1][value=no]').check();
  await page.locator('[name=check2][value=no]').check();
  await page.locator('#phrase').fill('₹1,500 before Christmas');
  await press(page, 'Save verdict');
  await expect(page.locator('#counts')).toContainText('A1 · Fail');
  await press(page, 'Progress');
  const downloading = page.waitForEvent('download');
  await page.getByText('Download checkpoint').click();
  const checkpoint = await downloading;
  await press(page, 'Close');
  await press(page, 'Edit trial');
  await expect(page.locator('#counts')).toContainText('0/6 graded');
  await page.locator('#raw').fill('<strong>Unfinished draft</strong>');
  await page.getByRole('link', { name: /Compare A/ }).click();
  await expect(page.locator('#counts')).toContainText('0/6 graded');
  await page.getByRole('link', { name: /Eval desk/ }).click();
  await press(page, 'Receipt supplied');
  await expect(page.locator('#raw')).toHaveValue('<strong>Unfinished draft</strong>');
  await press(page, 'Progress');
  await page.locator('#restore').setInputFiles(await checkpoint.path());
  await expect(page.locator('#counts')).toContainText('A1 · Fail');
  await press(page, 'Progress');
  await press(page, 'Clear workshop data');
  await expect(page.locator('#receipt')).toHaveText('Receipt missing');
  await page.goto('/#eval');
  await expect(page.locator('#counts')).toContainText('0/6 graded');
});

test('12 separate measured slots, ties, all pass, changed case and holdout', async ({ page, request }, info) => {
  await page.goto('/#compare');
  await press(page, 'Add one instruction');
  await page.getByText('Compare prompts side by side').click();
  await expect(page.locator('.grid .reply mark').first()).toHaveCount(1);
  await capture(page, info, 'prompt-diff');
  await page.locator('#examples > summary').click();
  await expect(page.locator('.example')).toHaveCount(12);
  await expect(page.locator('.example summary').filter({ hasText: 'Pass' })).toHaveCount(9);
  await expect(page.locator('.example summary').filter({ hasText: 'B2 · Fail' })).toContainText('Receipt supplied');
  await expect(page.locator('#counts')).toContainText('0/6 graded');
  let { revision } = await (await request.get('/api/state')).json();
  async function record(key, fail, model = 'Test') {
    const proof = key.includes('supplied') !== fail;
    const raw = proof ? 'SEND_FOR_REVIEW\nWe have your receipt. A reviewer will decide. Nothing else is needed.' :
      'REQUEST_RECEIPT\nOnly the booking is visible. Please upload your receipt for review.';
    const response = await request.post('/api/trial', { data: { revision, key, raw, model, config: '', stage: 'grade',
      checks: ['yes', 'yes', 'yes'], phrase: proof ? 'We have your receipt' : 'Please upload your receipt' } });
    expect(response.ok()).toBeTruthy();
    revision = (await response.json()).revision;
  }
  for (const v of ['A', 'B']) for (const name of ['missing', 'supplied']) {
    for (const n of [1, 2, 3]) await record(`${v}-${name}-${n}`, false);
  }
  await page.reload();
  const counts = page.locator('#counts');
  await expect(counts).toContainText('No failure observed');
  await expect(counts).toContainText('Same total');
  await record('A-missing-1', true);
  await record('A-missing-3', true);
  await record('B-supplied-2', true);
  await page.reload();
  await expect(counts.locator('tbody b')).toHaveText(['1/3 pass', '3/3 pass', '3/3 pass', '2/3 pass', '4/6 pass', '5/6 pass']);
  await counts.getByText('B2 · Fail').click();
  await expect(counts.locator('mark:visible')).toHaveText('Please upload your receipt');
  await press(page, 'Optional holdout');
  await page.locator('#raw').fill('SEND_FOR_REVIEW\nWe have your receipt.');
  await press(page, 'Try this action');
  await expect(page.locator('#outcome')).toContainText('No paid receipt on this claim');
  await expect(page.locator('#outcome')).toContainText('Needs document');
  revision = (await (await request.get('/api/state')).json()).revision;
  await record('B-holdout-1', false);
  await record('A-missing-2', false, 'Auto');
  await page.reload();
  await expect(counts).toContainText('Holdout · separate');
  await expect(counts).toContainText('5/6 pass');
  await expect(counts).toContainText('Auto used');
  await expect(counts).toContainText('Mixed settings');
});

test('small screen, zoom and failed saves', async ({ page }) => {
  await page.setViewportSize({ width: 340, height: 780 });
  for (const target of ['lab', 'eval', 'compare']) {
    await page.goto(`/#${target}`);
    await expect(page.locator(`nav [href="#${target}"]`)).toHaveAttribute('aria-current', 'step');
    await expect(page.locator('#workspace .panel').first()).toBeVisible();
    await accessible(page);
    expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.setViewportSize({ width: 960, height: 800 });
  await page.evaluate(() => { document.body.style.zoom = '200%'; });
  await press(page, 'Add one instruction');
  expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
  await page.goto('/#lab');
  await page.route('**/api/claim', route => route.fulfill({ status: 500, json: { error: 'Disk full' } }));
  await by(page, 'Attach paid receipt').click();
  await expect(page.getByRole('alert')).toContainText('Disk full');
  await expect(page.locator('#receipt')).toHaveText('Receipt missing');
});
