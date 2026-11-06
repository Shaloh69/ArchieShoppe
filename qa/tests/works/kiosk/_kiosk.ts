import type { Page } from '@playwright/test';

/**
 * Kiosk works helpers (Phase 5D). Signs a throwaway account in through the real /buy/login form
 * (design/references/pages/kiosk-buy-login/), the only way a person signs in at the kiosk, and waits for the flow to move on.
 */
export async function kioskSignIn(page: Page, who: { email: string; password: string }) {
  await page.goto('/buy/login', { waitUntil: 'load' });
  await page.locator('[data-buy-login="ready"]').waitFor({ timeout: 30_000 });
  await page.waitForFunction(() => {
    const el = document.querySelector('[data-bl-submit]');
    return !!el && Object.keys(el).some((k) => k.startsWith('__reactFiber'));
  });
  await page.getByLabel('Email', { exact: true }).fill(who.email);
  await page.getByLabel('Password', { exact: true }).fill(who.password);
  await page.locator('[data-bl-submit]').click();
  await page.waitForURL('**/buy/browse', { timeout: 20_000 });
}
