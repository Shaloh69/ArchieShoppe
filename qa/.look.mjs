import { chromium } from '@playwright/test';
const out = process.argv[2];
const routes = process.argv.slice(3);
const b = await chromium.launch();
for (const r of routes) {
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('console', m => { if (m.type() === 'error') console.log(r, 'console', m.text().slice(0, 200)); });
  p.on('pageerror', e => console.log(r, 'pageerror', e.message.slice(0, 200)));
  await p.goto('http://localhost:3003/' + r, { waitUntil: 'load', timeout: 120000 });
  await p.locator('[data-harness-ready]').waitFor({ timeout: 60000 });
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `${out}/${r.replace(/[^a-z0-9]+/gi, '_')}.png`, animations: 'disabled' });
}
await b.close();
