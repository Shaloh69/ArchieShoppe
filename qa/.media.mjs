// Untracked helper: list the figure media (img / video / source) on a docs page, with their alt/caption, so one
// figure can be downloaded and LOOKED AT as a reference (never the page around it).
// Usage: node qa/.media.mjs <url> [filter-regex]
import { chromium } from '@playwright/test';
const [url, filter = '.'] = process.argv.slice(2);
const re = new RegExp(filter, 'i');
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
await p.goto(url, { waitUntil: 'networkidle', timeout: 90000 }).catch(() => {});
for (let y = 0; y < 40; y++) { await p.mouse.wheel(0, 1200); await p.waitForTimeout(150); }
const media = await p.evaluate(() =>
  [...document.querySelectorAll('img, video, video source')].map((e) => {
    const fig = e.closest('figure');
    const cap = (fig?.querySelector('figcaption')?.textContent ?? e.getAttribute('alt') ?? '').trim().replace(/\s+/g, ' ');
    const src = e.currentSrc || e.getAttribute('src') || e.getAttribute('data-src') || '';
    return { tag: e.tagName.toLowerCase(), src, w: e.naturalWidth || e.videoWidth || 0, h: e.naturalHeight || e.videoHeight || 0, cap: cap.slice(0, 140) };
  }),
);
for (const m of media) if (m.src && re.test(m.src + ' ' + m.cap)) console.log(`${m.tag} ${m.w}x${m.h} | ${m.cap} | ${m.src}`);
await b.close();
