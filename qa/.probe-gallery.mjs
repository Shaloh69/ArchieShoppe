import { chromium } from '@playwright/test';
const themes = ['dawn','refresh','craft','sense','studio','taste','crave','ride','origin','colorblock','publisher','spotlight','trade'];
const b = await chromium.launch();
for (const t of themes) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  try {
    const base = `https://theme-${t}-demo.myshopify.com`;
    const r = await p.goto(base + '/products.json?limit=30', { timeout: 20000 });
    const j = JSON.parse(await p.innerText('body'));
    const prods = j.products.map(x => ({ h: x.handle, n: x.images.length }));
    // visit the product with most images
    prods.sort((a,b)=>b.n-a.n);
    const top = prods.slice(0,3);
    for (const pr of top) {
      await p.goto(`${base}/products/${pr.h}`, { timeout: 25000, waitUntil: 'domcontentloaded' });
      await p.waitForTimeout(1500);
      const info = await p.evaluate(() => ({
        thumbs: document.querySelectorAll('.thumbnail-list li, .thumbnail-slider li').length,
        layout: document.querySelector('.product')?.className.match(/product--[a-z_-]+/g)?.join(' '),
        video: document.querySelectorAll('deferred-media, video, .product__media-item--video, [data-media-type="video"], [data-media-type="external_video"]').length,
      }));
      console.log(t, pr.h, pr.n, JSON.stringify(info));
    }
  } catch (e) { console.log(t, 'ERR', String(e).slice(0,100)); }
  await p.close();
}
await b.close();
