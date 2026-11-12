import { chromium } from '@playwright/test';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
await p.goto('http://localhost:3003/welcome?view=choose', { waitUntil: 'load' }); await p.locator('[data-welcome-ready]').waitFor();
await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800);
console.log(await p.evaluate(() => ['.wl-top', '.wl-choose-head', '.wl-tasks', '.wl-task', '.wl-qr', '.qr-block', '.wl-foot', '.wl-foot-note', '.wl-choose', '[data-screen-root]', 'main'].map(s => { const e = document.querySelector(s); if (!e) return s + ' none'; const r = e.getBoundingClientRect(); return `${s} y=${Math.round(r.y)} h=${Math.round(r.height)}`; }).join('\n')));
await b.close();
