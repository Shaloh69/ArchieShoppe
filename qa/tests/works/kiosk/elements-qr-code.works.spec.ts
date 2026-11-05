import jsQR from 'jsqr';
import { PNG } from 'pngjs';
import type { Locator } from '@playwright/test';
import { expect, test } from '../_works';

/**
 * elements/qr-code works check (kiosk): what a phone reads is what the kiosk means. Each rendered code is screenshotted and
 * decoded with a real QR decoder (jsQR), centre mark included, and must decode to exactly its URL; the printed short URL is
 * that URL without the scheme; the configured cell decodes to the kiosk's own NEXT_PUBLIC_SHOP_URL (the one /welcome shows);
 * with no URL the unavailable state shows and no code is drawn. design/references/elements/qr-code/NOTES.md
 */

const HARNESS = '/harness/elements/qr-code';

async function decode(card: Locator): Promise<string | null> {
  const png = PNG.sync.read(await card.screenshot());
  return jsQR(new Uint8ClampedArray(png.data.buffer, png.data.byteOffset, png.data.length), png.width, png.height)?.data ?? null;
}

test.describe('qr block', () => {
  test('each code decodes to exactly its URL, and the short URL is printed under it', async ({ page }) => {
    await page.goto(HARNESS, { waitUntil: 'load', timeout: 60_000 });
    for (const [cell, url] of [
      ['active', 'http://localhost:3000/'],
      ['active-md', 'http://localhost:3000/auth/register'],
    ] as const) {
      const block = page.locator(`[data-cell="${cell}"] .qr-block`);
      await expect(block).toHaveAttribute('data-qr-state', 'active');
      expect(await decode(block.locator('.qr-card'))).toBe(url);
      await expect(block.locator('[data-qr-short]')).toHaveText(url.replace(/^https?:\/\//, '').replace(/\/$/, ''));
    }
  });

  test("the configured code is the kiosk's shop URL", async ({ page }) => {
    await page.goto(HARNESS, { waitUntil: 'load', timeout: 60_000 });
    const block = page.locator('[data-cell="configured"] .qr-block');
    const configured = await block.getAttribute('data-qr-value');
    expect(configured, 'NEXT_PUBLIC_SHOP_URL is set for the local kiosk').toMatch(/^https?:\/\//);
    await expect(block).toHaveAttribute('data-qr-state', 'active');
    expect(await decode(block.locator('.qr-card'))).toBe(configured);
  });

  test('without a URL no code is drawn', async ({ page }) => {
    await page.goto(HARNESS, { waitUntil: 'load', timeout: 60_000 });
    const block = page.locator('[data-cell="unavailable"] .qr-block');
    await expect(block).toHaveAttribute('data-qr-state', 'unavailable');
    await expect(block.locator('[data-qr-svg]')).toHaveCount(0);
    expect(await decode(block.locator('.qr-card'))).toBeNull();
  });
});
