/**
 * Shared by compare.ts and gate.ts: a QA-frozen browser page, a real UI sign-in, and the
 * settle sequence qa/scripts/screenshot.ts measured as necessary (fonts, mount fade-ins).
 * Kept separate from screenshot.ts so that ad-hoc tool stays a single readable file.
 */

import { chromium, devices, type Browser, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

export const ACCOUNTS: Record<string, { email: string; password: string }> = {
  admin: {
    email: process.env.ADMIN_EMAIL ?? 'admin@unithrift.edu.ph',
    password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!',
  },
  seller: { email: 'seller@demo.com', password: 'Demo1234!' },
  buyer: { email: 'buyer@demo.com', password: 'Demo1234!' },
  history: { email: 'student02@demo.uclm.edu.ph', password: 'Demo1234!' },
  // Seeded seller with real sales (seller@demo.com has none locally), for pages that show a seller's orders.
  sales: { email: 'student10@demo.uclm.edu.ph', password: 'Demo1234!' },
};

export async function launch(): Promise<Browser> {
  return chromium.launch();
}

/** A page with the QA-mode freeze applied at document creation (see screenshot.ts for why a MutationObserver). */
export async function qaPage(browser: Browser, viewport: { width: number; height: number }, touch = false): Promise<Page> {
  const context = await browser.newContext({ ...devices['Desktop Chrome'], viewport, hasTouch: touch });
  const page = await context.newPage();
  await page.addInitScript(() => {
    const apply = () => document.documentElement?.setAttribute('data-qa-mode', '1');
    if (document.documentElement) return apply();
    const observer = new MutationObserver(() => {
      if (document.documentElement) {
        apply();
        observer.disconnect();
      }
    });
    observer.observe(document, { childList: true });
  });
  return page;
}

/** Signs in through the app's own form: `/auth/login` in the shop and admin, `/buy/login` at the kiosk (no /auth there). */
export async function signIn(page: Page, origin: string, who: string, loginPath = '/auth/login') {
  const account = ACCOUNTS[who];
  if (!account) throw new Error(`login must be one of ${Object.keys(ACCOUNTS).join(', ')} (got "${who}")`);
  await page.goto(`${origin}${loginPath}`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('input[type="email"], input[name="email"]').first().fill(account.email);
  await page.locator('input[type="password"]').first().fill(account.password);
  await page.locator('button[type="submit"], button:has-text("Sign in")').first().click();
  await page.waitForURL((u) => !u.pathname.startsWith(loginPath), { timeout: 30_000 }).catch(() => {
    throw new Error(`login as "${who}" did not leave ${loginPath}: is the API up and the DB seeded?`);
  });
}

export async function settle(page: Page, waitFor?: string) {
  // Next's dev-mode indicator badge is dev tooling, not the app.
  await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });
  await page.mouse.move(0, 0);
  if (waitFor) await page.locator(waitFor).first().waitFor({ state: 'visible', timeout: 30_000 });
  await page.getByText(/Checking your session/).waitFor({ state: 'hidden', timeout: 15_000 }).catch(() => {});
  await page.evaluate(() => document.fonts.ready);
  // Loaded is not painted: a full-page capture painted large photos blank until they were decoded
  // (measured 2026-10-31 on theming/imagery). Images that failed are skipped.
  await page.evaluate(() =>
    Promise.all(Array.from(document.images).filter((i) => i.complete && i.naturalWidth).map((i) => i.decode().catch(() => {}))),
  );
  await page.waitForTimeout(1000);
}

const dataUrl = (file: string) => {
  const ext = file.split('.').pop()!.toLowerCase();
  const mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : `image/${ext}`;
  return `data:${mime};base64,${readFileSync(file).toString('base64')}`;
};

/**
 * Two (or more) images in labelled columns of equal width, saved as one PNG. Used for
 * side-by-side-<ref>.png and before-after-<viewport>.png. Columns scale to 900 px wide so a
 * 1080x1920 kiosk capture and a 2800 px reference read at the same size.
 */
export async function composite(browser: Browser, panels: { label: string; file: string }[], out: string) {
  const page = await browser.newPage({ viewport: { width: 940 * panels.length + 40, height: 800 } });
  const cols = panels
    .map(
      (p) => `<figure><figcaption>${p.label.replace(/</g, '&lt;')}</figcaption><img src="${dataUrl(p.file)}"></figure>`,
    )
    .join('');
  await page.setContent(`<!doctype html><html><head><style>
    body { margin: 0; padding: 20px; background: #1d1d1f; display: flex; gap: 40px; align-items: flex-start; font: 600 18px system-ui, sans-serif; color: #f5f5f7; }
    figure { margin: 0; width: 900px; }
    figcaption { margin-bottom: 12px; }
    img { width: 900px; height: auto; display: block; background: #fff; }
  </style></head><body>${cols}</body></html>`);
  await page.evaluate(() => Promise.all(Array.from(document.images).map((i) => i.decode())));
  await page.screenshot({ path: out, fullPage: true });
  await page.close();
}
