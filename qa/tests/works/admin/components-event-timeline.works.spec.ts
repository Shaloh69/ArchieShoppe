import type { Page } from '@playwright/test';
import { expect, test } from '../_works';

/**
 * components/event-timeline works check (design/references/components/event-timeline/NOTES.md): each harness frame draws the
 * steps its data implies, in time order, with the step to come last and faded; the wording is the admin's. The page
 * (pages/admin-refund-id) proves the same against the real API.
 */

const keys = (page: Page, frame: string) =>
  page.locator(`[data-frame="${frame}"] [data-step]`).evaluateAll((els) => els.map((e) => e.getAttribute('data-step')));
const tone = (page: Page, frame: string, step: string) =>
  page.locator(`[data-frame="${frame}"] [data-step="${step}"]`).getAttribute('data-tone');

test('each refund state draws its steps in order', async ({ page }) => {
  await page.goto('/harness/components/event-timeline', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();

  expect(await keys(page, 'waiting')).toEqual(['paid', 'asked', 'due']);
  expect(await tone(page, 'waiting', 'due')).toBe('next');
  await expect(page.locator('[data-frame="waiting"] [data-step="due"] [data-step-title]')).toHaveText('Return due by Thu 5 Nov, 4:00 PM');

  expect(await keys(page, 'returned-photo')).toEqual(['paid', 'asked', 'returned', 'decide']);
  await expect(page.locator('[data-frame="returned-photo"] [data-step="returned"] [data-step-text]')).toContainText('was photographed');
  await expect(page.locator('[data-frame="returned-no-photo"] [data-step="returned"] [data-step-text]')).toContainText('without a photo');

  expect(await keys(page, 'approved')).toEqual(['paid', 'asked', 'returned', 'decided']);
  await expect(page.locator('[data-frame="approved"] [data-step="decided"] [data-step-text]')).toContainText('₱472.50');
  await expect(page.locator('[data-frame="partial"] [data-step="decided"] [data-step-title]')).toHaveText('Part refunded');
  await expect(page.locator('[data-frame="partial"] [data-step="decided"] [data-step-text]')).toContainText('₱354.38');

  expect(await tone(page, 'denied', 'decided')).toBe('critical');
  await expect(page.locator('[data-frame="denied"] [data-step="decided"] [data-step-text]')).toContainText('A different calculator came back');
  expect((await keys(page, 'denied')).at(-1)).toMatch(/^settled-/);

  const expired = await keys(page, 'expired');
  expect(expired.slice(0, 3)).toEqual(['paid', 'asked', 'expired']);
  expect(expired).not.toContain('decided');
  expect(await tone(page, 'expired', 'expired')).toBe('caution');

  await expect(page.locator('[data-frame="unknown"] [data-step-title]').nth(2)).toHaveText('Locker reopened');
  await expect(page.locator('[data-frame="loading"] [data-event-timeline="loading"]')).toHaveAttribute('aria-busy', 'true');
});
