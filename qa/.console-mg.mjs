import { chromium } from '@playwright/test';
const b = await chromium.launch(); const p = await b.newPage();
p.on('console', m => { if (['error','warning'].includes(m.type())) console.log(m.type(), m.text().slice(0, 400)); });
p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 300)));
await p.goto(process.argv[2] ?? 'http://localhost:3000/harness/components/media-gallery'); await p.waitForTimeout(4000); await b.close();
