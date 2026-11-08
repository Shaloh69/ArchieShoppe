import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
await p.goto('http://localhost:3003/harness/motion/screen-transitions?live=routes&path=%2Fwelcome', { waitUntil: 'load', timeout: 90000 });
const s = p.locator('[data-screen-path]');
for (const to of ['/buy', '/buy/login', '/buy', '/buy/browse']) {
  await p.locator(`[data-route-link="${to}"]`).click();
  await p.waitForTimeout(800);
  console.log(to, await s.count(), await s.evaluateAll((els) => els.map((e) => e.getAttribute('data-screen-path') + ':' + e.getAttribute('data-screen-motion'))), p.url().split('?')[1]);
}
await b.close();
