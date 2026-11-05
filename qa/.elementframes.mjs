// Untracked helper: a timed frame strip of ONE element of a live docs demo (the design example only, never the page).
// Usage: node qa/.elementframes.mjs <url> <element-selector> <click-selector> <outDir> [frames=8] [stepMs=60] [repeats=2]
// Each repeat clicks <click-selector> once, then screenshots the element every stepMs. Files: <outDir>/f-<r>-<i>-<ms>.png
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
const [url, sel, click, out, n = '8', step = '60', rep = '2'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
await p.goto(url, { waitUntil: 'networkidle', timeout: 90000 }).catch(() => {});
const el = p.locator(sel).first();
await el.scrollIntoViewIfNeeded();
await p.waitForTimeout(800);
for (let r = 0; r < Number(rep); r++) {
  await p.locator(click).first().click();
  const t0 = Date.now();
  for (let i = 0; i < Number(n); i++) {
    const at = i * Number(step);
    const wait = t0 + at - Date.now();
    if (wait > 0) await p.waitForTimeout(wait);
    await el.screenshot({ path: `${out}/f-${r}-${String(i).padStart(2, '0')}-${Date.now() - t0}ms.png` });
  }
  await p.waitForTimeout(800);
}
console.log('done');
await b.close();
