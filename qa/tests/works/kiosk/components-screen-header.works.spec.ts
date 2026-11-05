import { expect, test } from '../_works';

/**
 * components/screen-header works check (kiosk): Back and Next really move the flow's step (the strip, the "n of N" line and
 * aria-current follow), Back disappears on the first step, Cancel fires; a screen outside a flow has no steps; the finished
 * flow marks every step done. The real flows (Back keeps what was typed, Cancel returns to welcome, no Back after a locker
 * opened) are proven by the kiosk page specs that compose this header. design/references/components/screen-header/NOTES.md
 */

const HARNESS = '/harness/components/screen-header';

test.describe('screen header', () => {
  test('Back and Next move the step; Back is gone on the first step; Cancel fires', async ({ page }) => {
    await page.goto(HARNESS, { waitUntil: 'load', timeout: 60_000 });
    const live = page.locator('[data-cell="live"]');
    const header = live.locator('[data-screen-header]');
    const state = live.locator('[data-live-step]');
    await expect(header).toHaveAttribute('data-screen-header', '2/4');
    await expect(live.locator('[data-step="current"] .sh-label')).toHaveText('Your item');
    await expect(live.locator('[aria-current="step"]')).toHaveCount(1);

    await live.locator('[data-sh-back]').click();
    await expect(state).toHaveAttribute('data-live-step', '0');
    await expect(header).toHaveAttribute('data-screen-header', '1/4');
    await expect(live.locator('[data-sh-count]')).toContainText('1of 4Your code');
    await expect(live.locator('[data-sh-back]')).toHaveCount(0);

    await live.locator('[data-live-next]').click();
    await live.locator('[data-live-next]').click();
    await expect(header).toHaveAttribute('data-screen-header', '3/4');
    await expect(live.locator('[data-step="done"]')).toHaveCount(2);

    await live.locator('[data-sh-cancel]').click();
    await live.locator('[data-sh-cancel]').click();
    await expect(state).toHaveAttribute('data-live-cancelled', '2');
  });

  test('outside a flow there are no steps; a finished flow is all done', async ({ page }) => {
    await page.goto(HARNESS, { waitUntil: 'load', timeout: 60_000 });
    await expect(page.locator('[data-cell="none"] [data-screen-header]')).toHaveAttribute('data-screen-header', 'none');
    await expect(page.locator('[data-cell="none"] .sh-steps')).toHaveCount(0);
    await expect(page.locator('[data-cell="buy-done"] [data-step="done"]')).toHaveCount(4);
    await expect(page.locator('[data-cell="buy-done"] [data-sh-count]')).toContainText('Done');
  });
});
