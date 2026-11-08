// node shot.mjs outdir route... : full-page 1080x1920 captures of kiosk routes, QA mode, waits for [data-welcome-ready] etc.
import { chromium } from '@playwright/test';
const [out, wait, ...routes] = process.argv.slice(2);
const b = await chromium.launch();
for (const r of routes) {
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => console.log(r, 'pageerror', e.message.slice(0, 300)));
  p.on('console', m => { if (m.type() === 'error') console.log(r, 'console', m.text().slice(0, 300)); });
  await p.goto('http://localhost:3003' + r, { waitUntil: 'load', timeout: 120000 });
  if (wait !== '-') await p.locator(wait).first().waitFor({ timeout: 60000 }).catch(e => console.log(r, 'wait failed'));
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1500);
  const f = `${out}/${r.replace(/[^a-z0-9]+/gi, '_')}.png`;
  await p.screenshot({ path: f, fullPage: true, animations: 'disabled' });
  console.log('saved', f, await p.evaluate(() => document.documentElement.scrollHeight));
}
await b.close();
