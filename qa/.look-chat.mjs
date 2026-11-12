import { chromium } from '@playwright/test';
const [email, thread, out] = process.argv.slice(2);
const b = await chromium.launch();
for (const [w,h] of [[1440,900],[390,844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto('http://localhost:3000/auth/login?next=/messages');
  await p.getByLabel(/^Email/).fill(email);
  await p.getByLabel(/^Password\s*\*?$/).fill('Demo1234!');
  await p.getByRole('button', { name: /^(Log in|Sign in)$/ }).click();
  await p.waitForURL((u) => u.pathname === '/messages', { timeout: 30000 });
  await p.goto(`http://localhost:3000/messages?thread=${thread}`);
  await p.waitForSelector('[data-chat-messages]', { timeout: 30000 }).catch(async (e) => { await p.screenshot({ path: out + '/chat-fail-' + w + '.png' }); throw e; });
  await p.waitForTimeout(800);
  await p.screenshot({ path: `${out}/chat-${w}.png` });
  if (w === 390) { await p.goto('http://localhost:3000/messages'); await p.waitForSelector('[data-chat-row]'); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/chat-list-${w}.png` }); }
  await p.close();
}
await b.close();
