import { chromium } from '@playwright/test';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://localhost:3000/harness/components/media-gallery'); await p.waitForTimeout(3000);
const r = await p.evaluate(() => {
  const btn = document.querySelector('[data-frame="video"] [data-gallery-play]');
  const b = btn.getBoundingClientRect();
  const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
  const cs = (e) => { const s = getComputedStyle(e); return { pos: s.position, z: s.zIndex, tr: s.transform, pe: s.pointerEvents }; };
  const slide = btn.closest('[data-gallery-slide]');
  return { rect: b.toJSON(), hit: hit?.outerHTML.slice(0, 120), btn: cs(btn), video: cs(btn.parentElement.querySelector('video')), slideInert: slide.hasAttribute('inert'), slideAria: slide.getAttribute('aria-hidden'), current: btn.closest('.media-gallery').getAttribute('data-gallery-current') };
});
console.log(JSON.stringify(r, null, 1));
await b.close();
