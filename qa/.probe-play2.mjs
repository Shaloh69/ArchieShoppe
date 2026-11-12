import { chromium } from '@playwright/test';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://localhost:3000/harness/components/media-gallery'); await p.waitForTimeout(3000);
const g = p.locator('[data-frame="video"] .media-gallery');
const probe = () => p.evaluate(() => {
  const btn = document.querySelector('[data-frame="video"] [data-gallery-play]');
  if (!btn) return 'no button';
  const b = btn.getBoundingClientRect();
  const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
  const slide = btn.closest('[data-gallery-slide]');
  return { hit: hit?.tagName + '.' + hit?.className, inert: slide.hasAttribute('inert'), op: getComputedStyle(slide).opacity };
});
console.log('start', JSON.stringify(await probe()));
await g.locator('[data-gallery-thumb="0"]').click(); await p.waitForTimeout(500);
console.log('on 0', JSON.stringify(await probe()));
await g.locator('[data-gallery-thumb="3"]').click(); await p.waitForTimeout(500);
console.log('back on 3', JSON.stringify(await probe()));
try { await g.locator("[data-gallery-play]").click({ timeout: 3000 }); console.log("click ok", await g.getAttribute("data-gallery-video")); } catch (e) { console.log("click failed", e.message.slice(0, 3000)); }
await b.close();
