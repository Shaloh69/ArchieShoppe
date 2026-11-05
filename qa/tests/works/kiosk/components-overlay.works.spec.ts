import { expect, test } from '../_works';

/**
 * components/overlay works check (kiosk): closed until its button is pressed; Next / Previous move through the four steps
 * (Previous off on step 1), the last step's "Got it" closes; Buying / Selling switches track from step 1; the close X and
 * Escape close it; while open, the screen behind takes no taps. design/references/components/overlay/NOTES.md
 */

const LIVE = '/harness/components/overlay?view=live';

test.describe('how it works overlay', () => {
  test('opens only when asked, steps through, and closes on the last step', async ({ page }) => {
    await page.goto(LIVE, { waitUntil: 'load', timeout: 60_000 });
    const overlay = page.locator('[data-overlay]');
    await page.locator('[data-live-open]').waitFor();
    await page.waitForTimeout(1500);
    await expect(overlay, 'never shown by itself').toHaveCount(0);
    await page.locator('[data-live-open]').click();
    await expect(overlay).toHaveAttribute('data-step', '1');
    await expect(page.locator('[data-hiw-prev]')).toBeDisabled();
    for (const n of ['2', '3', '4']) {
      await page.locator('[data-hiw-next]').click();
      await expect(overlay).toHaveAttribute('data-step', n);
      await expect(page.locator('[data-hiw-count]')).toHaveText(`Step ${n} of 4`);
    }
    await page.locator('[data-hiw-prev]').click();
    await expect(overlay).toHaveAttribute('data-step', '3');
    await page.locator('[data-hiw-next]').click();
    await expect(page.locator('[data-hiw-next]')).toHaveText('Got it');
    await page.locator('[data-hiw-next]').click();
    await expect(overlay).toHaveCount(0);
  });

  test('the track switch, the close X and Escape; the screen behind takes no taps', async ({ page }) => {
    await page.goto(LIVE, { waitUntil: 'load', timeout: 60_000 });
    const overlay = page.locator('[data-overlay]');
    await page.locator('[data-live-open]').click();
    await page.locator('[data-hiw-next]').click();
    await page.locator('[data-hiw-track="sell"]').click();
    await expect(overlay).toHaveAttribute('data-track', 'sell');
    await expect(overlay).toHaveAttribute('data-step', '1');
    await expect(page.locator('#hiw-title')).toHaveText('List it on your phone first');

    // A tap where the button behind sits lands on the scrim, not the button.
    const behind = page.locator('[data-live-behind]');
    const box = (await behind.boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(behind).toHaveAttribute('data-taps', '0');

    await page.locator('[data-hiw-close]').click();
    await expect(overlay).toHaveCount(0);
    await page.locator('[data-live-open]').click();
    await expect(overlay).toHaveAttribute('data-track', 'buy');
    await page.keyboard.press('Escape');
    await expect(overlay).toHaveCount(0);
  });
});
