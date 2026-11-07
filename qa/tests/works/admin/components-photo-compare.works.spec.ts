import type { Page } from '@playwright/test';
import { expect, test } from '../_works';

/**
 * components/photo-compare works check (design/references/components/photo-compare/NOTES.md): the harness's frames switch
 * between side by side and the slider; the slider's divider follows a drag and the keyboard (aria-valuenow and the drop-off
 * photo's clip move together); a second return photo's thumbnail swaps the compared photo and its verdict; the slider is
 * refused (disabled) when a photo is missing; a photo that fails to load says so. The page (pages/admin-refund-id) proves the
 * real captures from the API render.
 */

const frame = (page: Page, name: string) => page.locator(`[data-frame="${name}"]`);

async function open(page: Page) {
  await page.goto('/harness/components/photo-compare', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
}

const clipOf = (page: Page) =>
  frame(page, 'slider').locator('[data-slider-before]').evaluate((el) => (el as HTMLElement).style.clipPath);

test('switches between side by side and the slider', async ({ page }) => {
  await open(page);
  const f = frame(page, 'approved');
  await expect(f.locator('[data-compare-pair]')).toBeVisible();
  await f.locator('[data-segment="slider"]').click();
  await expect(f.locator('[data-slider]')).toBeVisible();
  await expect(f.locator('[data-photo-compare]')).toHaveAttribute('data-photo-compare', 'slider');
  await f.locator('[data-segment="side"]').click();
  await expect(f.locator('[data-compare-pair]')).toBeVisible();
});

test('the slider follows the keyboard and a drag', async ({ page }) => {
  await open(page);
  const handle = frame(page, 'slider').locator('[data-slider-handle]');
  await expect(handle).toHaveAttribute('aria-valuenow', '50');
  expect(await clipOf(page)).toBe('inset(0px 50% 0px 0px)');

  await handle.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(handle).toHaveAttribute('aria-valuenow', '60');
  expect(await clipOf(page)).toBe('inset(0px 40% 0px 0px)');
  await page.keyboard.press('Home');
  await expect(handle).toHaveAttribute('aria-valuenow', '0');
  await page.keyboard.press('End');
  await expect(handle).toHaveAttribute('aria-valuenow', '100');

  const box = (await frame(page, 'slider').locator('[data-slider]').boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.25, box.y + box.height / 2, { steps: 5 });
  await page.mouse.up();
  const now = Number(await handle.getAttribute('aria-valuenow'));
  expect(now).toBeGreaterThanOrEqual(23);
  expect(now).toBeLessThanOrEqual(27);
  expect(await clipOf(page)).toBe(`inset(0px ${100 - now}% 0px 0px)`);
});

test('a second return photo swaps the compared photo and its verdict', async ({ page }) => {
  await open(page);
  const f = frame(page, 'several');
  await expect(f.locator('[data-verdict]')).toHaveAttribute('data-verdict', 'REJECTED');
  await expect(f.locator('[data-print="Returned"] img')).toHaveAttribute('src', /other-4x3/);
  await f.locator('[data-thumb="1"]').click();
  await expect(f.locator('[data-thumb="1"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(f.locator('[data-verdict]')).toHaveAttribute('data-verdict', 'APPROVED');
  await expect(f.locator('[data-print="Returned"] img')).toHaveAttribute('src', /dropoff-4x3/);
});

test('missing and broken photos: the slider is refused, the frames say why', async ({ page }) => {
  await open(page);
  for (const [name, text] of [
    ['no-photo-return', 'Returned without a photo'],
    ['not-returned', 'Not returned yet'],
    ['no-dropoff', 'No drop-off photo'],
    ['broken', 'Photo unavailable'],
  ] as const) {
    await expect(frame(page, name).locator('[data-photo-compare]').getByText(text)).toBeVisible();
  }
  for (const name of ['no-photo-return', 'not-returned', 'no-dropoff', 'broken']) {
    await expect(frame(page, name).locator('[data-segment="slider"] input')).toBeDisabled();
  }
  // Fixture photos really load (naturalWidth > 0) where they should.
  const widths = await frame(page, 'approved').locator('img').evaluateAll((els) => els.map((e) => (e as HTMLImageElement).naturalWidth));
  expect(widths.every((w) => w > 0)).toBe(true);
});
