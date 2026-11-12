import { chromium } from '@playwright/test';
const b = await chromium.launch();
for (const vp of [{width:1440,height:900},{width:390,height:844}]) {
const p = await b.newPage({ viewport: vp, deviceScaleFactor: 2 });
await p.goto('https://theme-sense-demo.myshopify.com/products/natural-vegan-lip-balm-lemon-lime', { waitUntil: 'domcontentloaded' });
await p.waitForTimeout(3000);
const info = await p.evaluate(() => [...document.querySelectorAll('media-gallery li')].map(li => ({ cls: li.className.slice(0,80), vid: !!li.querySelector('deferred-media,video'), r: li.getBoundingClientRect().toJSON() })));
console.log(vp.width, JSON.stringify(info.slice(0,8)));
const el = await p.$('media-gallery li:has(deferred-media)');
if (el) { await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(2500); await el.screenshot({ path: `C:/Users/Shaloh/AppData/Local/Temp/claude/774739f9f5b1bbbe/bcc198ee-d433-4e4a-8205-ec2e6178d9b3/scratchpad/sense-video-${vp.width}.png` }); }
await p.close();
}
await b.close();
