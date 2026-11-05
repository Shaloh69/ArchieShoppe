import type { Page } from '@playwright/test';
import { expect, test } from '../_works';

/**
 * motion/modal-motion works check (design/references/motion/modal-motion/NOTES.md). The live cell (?live=modals) opens the
 * real ConfirmDialog and FormDialog. 1 dialog out: Cancel sets data-closing and runs modal-out (140 ms) while the dialog is
 * still open, then it closes, the panel is gone, focus is back on the opener; 2 sheet out at 390: modal-sheet-out (180 ms);
 * 3 Escape leaves the same way; 4 reopening during the exit keeps it open and drawn; 5 reduced motion: closes at once.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

async function motionOn(page: Page) {
  await page.addInitScript(() => {
    const strip = () => document.documentElement?.removeAttribute('data-qa-mode');
    new MutationObserver(strip).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-qa-mode'] });
    strip();
  });
}
const confirm = (page: Page) => page.locator('dialog[data-live-confirm]');
const form = (page: Page) => page.locator('dialog[data-live-form]');
const panelAnims = (d: ReturnType<typeof confirm>) =>
  d.evaluate((el) => {
    const p = el.querySelector('[data-modal-panel]');
    return p ? p.getAnimations().map((a) => `${(a as CSSAnimation).animationName}:${(a.effect as KeyframeEffect).getTiming().duration}`) : null;
  });

async function open(page: Page) {
  await page.goto('/harness/motion/modal-motion?live=modals', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-live-modals]').waitFor();
}

test.describe('modal motion', () => {
  test('a dialog leaves the way it came, then closes and gives focus back', async ({ page }) => {
    await motionOn(page);
    await open(page);
    await page.locator('[data-open="confirm"]').click();
    await expect(confirm(page)).toHaveAttribute('open', '');
    await page.waitForTimeout(300);
    await confirm(page).locator('[data-modal-cancel]').click();
    await expect(confirm(page)).toHaveAttribute('data-closing', '');
    await expect(confirm(page)).toHaveAttribute('open', ''); // still open while it leaves
    expect(await panelAnims(confirm(page))).toEqual(['modal-out:140']);
    await expect(confirm(page)).not.toHaveAttribute('open', '', { timeout: 2_000 });
    await expect(confirm(page)).not.toHaveAttribute('data-closing', '');
    await expect(confirm(page).locator('[data-modal-panel]')).toHaveCount(0);
    await expect(page.locator('[data-open="confirm"]')).toBeFocused();
  });

  test('Escape leaves the same way; reopening during the exit keeps it open', async ({ page }) => {
    await motionOn(page);
    await open(page);
    await page.locator('[data-open="confirm"]').click();
    await expect(confirm(page)).toHaveAttribute('open', '');
    await page.waitForTimeout(300);
    await page.keyboard.press('Escape');
    await expect(confirm(page)).toHaveAttribute('data-closing', '');
    await expect(confirm(page)).not.toHaveAttribute('open', '', { timeout: 2_000 });

    await page.locator('[data-open="confirm"]').click();
    await expect(confirm(page)).toHaveAttribute('open', '');
    await page.waitForTimeout(300);
    await confirm(page).locator('[data-modal-cancel]').click();
    await expect(confirm(page)).toHaveAttribute('data-closing', '');
    // reopen at once, from the page behind (the opener is under the scrim: press it through the API the page has)
    await page.evaluate(() => (document.querySelector('[data-open="confirm"]') as HTMLButtonElement).click());
    await page.waitForTimeout(400);
    await expect(confirm(page)).toHaveAttribute('open', '');
    await expect(confirm(page)).not.toHaveAttribute('data-closing', '');
    await expect(confirm(page).locator('[data-modal-panel]')).toHaveCount(1);
  });

  test('on a phone the form sheet slides back down', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await motionOn(page);
    await open(page);
    await page.locator('[data-open="form"]').click();
    await expect(form(page)).toHaveAttribute('open', '');
    await page.waitForTimeout(400);
    await form(page).locator('[data-modal-cancel]').click();
    expect(await panelAnims(form(page))).toEqual(['modal-sheet-out:180']);
    await expect(form(page)).not.toHaveAttribute('open', '', { timeout: 2_000 });
    await expect(page.locator('[data-open="form"]')).toBeFocused();
  });

  test('reduced motion: closes at once, focus still returns', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await motionOn(page);
    await open(page);
    await page.locator('[data-open="confirm"]').click();
    await expect(confirm(page)).toHaveAttribute('open', '');
    await confirm(page).locator('[data-modal-cancel]').click();
    expect(await confirm(page).evaluate((d) => d.hasAttribute('data-closing'))).toBe(false);
    await expect(confirm(page)).not.toHaveAttribute('open', '');
    await expect(page.locator('[data-open="confirm"]')).toBeFocused();
  });
});
