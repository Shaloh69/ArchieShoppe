import { chromium } from '@playwright/test';
const b = await chromium.launch();
for (const url of process.argv.slice(2)) {
  const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
  try {
    await p.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
    for (let y = 0; y < 30; y++) { await p.mouse.wheel(0, 1500); await p.waitForTimeout(250); }
    const imgs = await p.evaluate(() => [...document.querySelectorAll('img, source')].map(i => ({ s: i.currentSrc || i.src || i.srcset, a: i.alt || '', w: i.naturalWidth || 0, h: i.naturalHeight || 0 })).filter(i => i.s && !/svg|icon|logo|avatar/i.test(i.s)));
    console.log('###', url, imgs.length);
    for (const i of imgs) console.log(i.w + 'x' + i.h, '|', i.a.slice(0, 110), '|', i.s.slice(0, 200));
  } catch (e) { console.log('###', url, 'ERR', e.message.slice(0, 100)); }
}
await b.close();
