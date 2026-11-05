import { chromium } from '@playwright/test';
const [out, path] = process.argv.slice(2);
const b = await chromium.launch();
for (const [w,h] of [[390,844],[1440,900]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  p.on('console', m => { if (m.type()==='error' && !/401/.test(m.text())) console.log('console', m.text().slice(0,200)); });
  await p.addInitScript(() => document.documentElement && document.documentElement.setAttribute('data-qa-mode','1'));
  await p.goto('http://localhost:3000/' + path, { waitUntil: 'load', timeout: 90000 });
  await p.locator('[data-harness-ready]').waitFor(); await p.waitForTimeout(2000);
  await p.screenshot({ path: `${out}/card-${w}.png`, fullPage: true });
}
await b.close();
