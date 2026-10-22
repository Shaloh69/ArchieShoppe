import { test, expect, Page } from '@playwright/test';

import { loginAs } from './visual/_visual-helpers';
import { expectSettled, gotoSettled, readFrameLog, routeMotion, startFrameLog } from './_page-transition-helpers';

/**
 * Phase 5B §5B.6 — admin page transitions. Every admin route is a sidebar destination, so
 * every navigation is a `top` fade-through (docs/decisions/phase-5b-page-transitions.md).
 * Same guarantees as the shop spec: rapid sidebar clicks land on the last one, nothing
 * stays stuck, and the leaving page is the old page, not the destination.
 */

const sidebarLink = (page: Page, href: string) => page.locator(`aside a[href="${href}"]:visible`).first();

async function openOverview(page: Page) {
  await loginAs(page, 'admin');
  await gotoSettled(page, '/overview');
}

test('rapid sidebar clicks: the last one wins, nothing stuck, page stays interactive', async ({ page }) => {
  await openOverview(page);

  await sidebarLink(page, '/transactions').click();
  await sidebarLink(page, '/refunds').click(); // inside the first click's 140ms exit

  await page.waitForURL('**/refunds', { timeout: 15_000 });
  await expectSettled(page);
  expect(await routeMotion(page)).toBe('top');

  await sidebarLink(page, '/top-ups').click();
  await page.waitForURL('**/top-ups', { timeout: 15_000 });
  await expectSettled(page);
});

test('the leaving page keeps its own content through its exit', async ({ page }) => {
  await openOverview(page);
  const overviewText = (await page.locator('[data-page-transition]').innerText()).slice(0, 60).trim();
  expect(overviewText.length).toBeGreaterThan(0);

  await startFrameLog(page);
  await sidebarLink(page, '/audit').click();
  const frames = await readFrameLog(page);

  const exitFrames = frames.filter((f) => f.path === '/audit' && f.oldConnected);
  expect(exitFrames.length, 'the old page should still be on screen for its exit').toBeGreaterThan(0);
  for (const f of exitFrames) {
    expect(f.oldText, `frame at ${f.t}ms`).toContain(overviewText.split('\n')[0]);
  }
  await expectSettled(page);
});
