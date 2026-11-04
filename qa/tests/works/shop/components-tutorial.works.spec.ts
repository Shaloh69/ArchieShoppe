import type { Page } from '@playwright/test';
import { expect, test } from '../_works';

/**
 * components/tutorial works check (design/references/components/tutorial/NOTES.md): the harness's live cell
 * (?live=tutorial) opens the real dialog in the top layer. 1 opens on Buying step 1 of 4, Next and Back move
 * and the Stepper agrees; 2 Selling has 5 steps and a finished step in the Stepper goes back; 3 Got it, Skip,
 * Close and Escape each close it and write ut_tutorial_seen; 4 the scrim does not close it, Tab stays inside,
 * focus returns to the opener; 5 blocked storage does not break it.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

const KEY = 'ut_tutorial_seen';
const dialog = (page: Page) => page.locator('dialog[data-live-dialog][open]');
const stored = (page: Page) => page.evaluate((k) => localStorage.getItem(k), KEY);

async function openTour(page: Page) {
  await page.goto('/harness/components/tutorial?live=tutorial', { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-tour-seen]')).toBeVisible({ timeout: 30_000 });
  await page.locator('[data-tour-open]').click();
  await expect(dialog(page)).toBeVisible();
}

test.describe('tutorial', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript((k) => {
      if (!sessionStorage.getItem('__t')) {
        sessionStorage.setItem('__t', '1');
        localStorage.removeItem(k);
      }
    }, KEY);
  });

  test('opens on Buying step 1; Next, Back and the Stepper agree; Selling has 5 steps', async ({ page }) => {
    await openTour(page);
    const d = dialog(page);
    await expect(d.locator('[data-tutorial-step]')).toHaveAttribute('data-tutorial-step', 'browse');
    await expect(d.locator('[data-stepper-line]')).toContainText('of 4');
    await expect(d.locator('[data-tutorial-next]')).toBeFocused();
    await expect(d.locator('[data-tutorial-back]')).toBeDisabled();

    await d.locator('[data-tutorial-next]').click();
    await expect(d.locator('[data-tutorial-step]')).toHaveAttribute('data-tutorial-step', 'pay');
    await expect(d.locator('[data-step="pay"]')).toHaveAttribute('aria-current', 'step');
    await d.locator('[data-tutorial-next]').click();
    await d.locator('[data-tutorial-back]').click();
    await expect(d.locator('[data-tutorial-step]')).toHaveAttribute('data-tutorial-step', 'pay');
    expect(await d.innerText()).not.toMatch(/verified/i);

    // a finished step in the Stepper goes back to it
    await d.locator('[data-tutorial-next]').click();
    await d.locator('[data-step-button="browse"]').click();
    await expect(d.locator('[data-tutorial-step]')).toHaveAttribute('data-tutorial-step', 'browse');

    // Selling: 5 steps, starts at step 1
    await d.locator('[data-tutorial-next]').click();
    await d.locator('[data-segment="sell"]').click();
    await expect(d.locator('[data-tutorial-step]')).toHaveAttribute('data-tutorial-step', 'list');
    await expect(d.locator('[data-stepper] [data-step]')).toHaveCount(5);
    await expect(d.locator('[data-tutorial-back]')).toBeDisabled();
    expect(await stored(page)).toBeNull();
  });

  test('Got it, Skip tour, Close and Escape each close it and write the seen flag', async ({ page }) => {
    for (const how of ['got-it', 'skip', 'close', 'escape'] as const) {
      await page.goto('/harness/components/tutorial?live=tutorial', { waitUntil: 'load', timeout: 60_000 });
      await expect(page.locator('[data-tour-seen]')).toBeVisible({ timeout: 30_000 });
      await page.evaluate((k) => localStorage.removeItem(k), KEY);
      await page.locator('[data-tour-open]').click();
      const d = dialog(page);
      await expect(d).toBeVisible();
      if (how === 'got-it') {
        for (let i = 0; i < 3; i++) await d.locator('[data-tutorial-next]').click();
        await expect(d.locator('[data-tutorial-next]')).toHaveText('Got it');
        await d.locator('[data-tutorial-next]').click();
      } else if (how === 'skip') await d.locator('[data-tutorial-skip]').click();
      else if (how === 'close') await d.locator('[data-modal-close]').click();
      else await page.keyboard.press('Escape');
      await expect(page.locator('dialog[data-live-dialog]')).not.toHaveAttribute('open', '');
      expect(await stored(page), how).toBe('1');
      await expect(page.locator('[data-tour-seen="true"]')).toBeVisible();
      await expect(page.locator('[data-tour-open]')).toBeFocused(); // focus returns to the opener
    }
  });

  test('the scrim does not close it and Tab stays inside', async ({ page }) => {
    await openTour(page);
    const d = dialog(page);
    await page.mouse.click(3, 3); // the scrim, outside the panel
    await expect(d).toBeVisible();
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !!document.activeElement?.closest('dialog[open]'))).toBe(true);
    }
    expect(await stored(page)).toBeNull();
  });

  test('blocked storage does not break it', async ({ page }) => {
    await page.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new Error('blocked');
      };
      Storage.prototype.getItem = () => {
        throw new Error('blocked');
      };
    });
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await openTour(page);
    await dialog(page).locator('[data-tutorial-skip]').click();
    await expect(page.locator('dialog[data-live-dialog]')).not.toHaveAttribute('open', '');
    expect(errors).toEqual([]);
  });
});
