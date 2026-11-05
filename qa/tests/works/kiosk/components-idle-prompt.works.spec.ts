import { expect, test } from '../_works';

/**
 * components/idle-prompt works check (kiosk), on the real timing hook with Playwright's fake clock: nothing before 30 s idle;
 * at 30 s the prompt shows 15; I am still here hides it and restarts the count; a touch during the idle count delays it; zero
 * calls the timeout exactly once; Start over ends at once. design/references/components/idle-prompt/NOTES.md
 */

const LIVE = '/harness/components/idle-prompt?view=live';

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-06T04:00:00.000Z') });
  await page.goto(LIVE, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-live-touch]').waitFor();
});

test('the warning comes at 30 s, counts 15, and Stay restarts', async ({ page }) => {
  const prompt = page.locator('[data-idle-prompt]');
  // The count starts when the page mounts, a moment after the clock is installed: margins around the 30 s mark.
  await page.clock.runFor(28_000);
  await expect(prompt).toHaveCount(0);
  await page.clock.runFor(4_000);
  await expect(prompt).toHaveAttribute('data-idle-prompt', /^1[345]$/);
  await page.clock.runFor(8_000);
  await expect(prompt).toHaveAttribute('data-idle-prompt', /^[5-7]$/);
  await page.locator('[data-idle-stay]').click();
  await expect(prompt).toHaveCount(0);
  await page.clock.runFor(29_000);
  await expect(prompt, 'the idle count started again').toHaveCount(0);
  await expect(page.locator('[data-live-timeouts]')).toHaveAttribute('data-live-timeouts', '0');
});

test('a touch delays it; zero times out exactly once; Start over ends at once', async ({ page }) => {
  const prompt = page.locator('[data-idle-prompt]');
  const timeouts = page.locator('[data-live-timeouts]');
  await page.clock.runFor(25_000);
  await page.locator('[data-live-touch]').click();
  await page.clock.runFor(25_000);
  await expect(prompt).toHaveCount(0);
  await page.clock.runFor(21_000);
  await expect(timeouts).toHaveAttribute('data-live-timeouts', '1');
  await page.clock.runFor(10_000);
  await expect(timeouts, 'only once').toHaveAttribute('data-live-timeouts', '1');

  await page.locator('[data-live-touch]').click();
  await page.clock.runFor(31_000);
  await page.locator('[data-idle-start-over]').click();
  await expect(timeouts).toHaveAttribute('data-live-timeouts', '2');
  await expect(prompt).toHaveCount(0);
});
