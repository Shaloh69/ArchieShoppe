// Untracked helper: for each Dribbble shot URL, print its title and the shot's own CDN files (first = the shot).
// Usage: node qa/.dribbble.mjs <shot-url> ...   then download with curl and LOOK at each before using it.
import { chromium } from '@playwright/test';
const b = await chromium.launch();
for (const url of process.argv.slice(2)) {
  const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
  try {
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await p.waitForTimeout(2500);
    if (!/\/shots\/\d+/.test(url)) {
      // a collection or profile: only used to find single shots, never as a reference
      const links = await p.evaluate(() => [...new Set([...document.querySelectorAll('a[href*="/shots/"]')].map((a) => a.getAttribute('href')).filter((v) => /\/shots\/\d+-/.test(v)))].slice(0, 20));
      console.log('### list', url);
      for (const l of links) console.log('    https://dribbble.com' + l);
      await p.close();
      continue;
    }
    const r = await p.evaluate(() => {
      const seen = [];
      document.querySelectorAll('img, source, video').forEach((e) => {
        for (const a of ['src', 'srcset', 'data-src', 'data-srcset', 'poster']) {
          const v = e.getAttribute(a);
          if (!v) continue;
          for (const s of v.split(',')) {
            const u = s.trim().split(' ')[0];
            if (!/userupload|screenshots/.test(u)) continue;
            const base = u.split('?')[0];
            if (!seen.includes(base)) seen.push(base);
          }
        }
      });
      return { t: document.title, files: seen.slice(0, 4) };
    });
    console.log('###', url, '|', r.t);
    for (const f of r.files) console.log('   ', f);
  } catch (e) {
    console.log('###', url, 'ERR', e.message.slice(0, 100));
  }
  await p.close();
}
await b.close();
