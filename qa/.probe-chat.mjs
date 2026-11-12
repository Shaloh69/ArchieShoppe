import { chromium } from '@playwright/test';
const [email, thread] = process.argv.slice(2);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://localhost:3000/auth/login?next=/messages');
await p.getByLabel(/^Email/).fill(email); await p.getByLabel(/^Password\s*\*?$/).fill('Demo1234!');
await p.getByRole('button', { name: /^(Log in|Sign in)$/ }).click();
await p.waitForURL((u) => u.pathname === '/messages'); await p.goto(`http://localhost:3000/messages?thread=${thread}`);
await p.waitForSelector('[data-chat-messages]');
console.log(JSON.stringify(await p.evaluate(() => {
  const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), h: Math.round(b.height), display: getComputedStyle(e).display }; };
  return { top: r('[data-site-nav="top"]'), tabs: r('[data-site-nav="tabs"]'), head: r('.messages-head'), panes: r('.messages-panes'), composer: r('[data-chat-composer]'), account: r('.site-account'), tools: r('.site-tools'), main: getComputedStyle(document.querySelector('.messages-main')).paddingBottom, docW: document.documentElement.scrollWidth };
})));
await b.close();
