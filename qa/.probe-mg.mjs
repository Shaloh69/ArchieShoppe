import { chromium } from '@playwright/test';
const b = await chromium.launch(); const p = await b.newPage();
await p.goto('http://localhost:3000/harness/components/media-gallery'); await p.waitForTimeout(2500);
console.log(await p.evaluate(() => [...document.querySelectorAll('[data-gallery-slide]')].slice(0,3).map(e => e.outerHTML.slice(0,160))));
console.log('auto', await p.evaluate(() => [...document.querySelectorAll('[data-gallery-auto]')].map(e => e.getAttribute('data-gallery-auto'))));
console.log('qa', await p.evaluate(() => document.documentElement.getAttribute('data-qa-mode')));
await b.close();
