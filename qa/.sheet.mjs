// Contact sheet: node sheet.mjs out.png cols w a.png b.png ... (each scaled to width w, labelled)
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const [out, cols, w, ...files] = process.argv.slice(2);
const cells = files.map(f => `<figure><img src="data:image/png;base64,${readFileSync(f).toString('base64')}"><figcaption>${f.split(/[\/]/).slice(-3).join('/')}</figcaption></figure>`).join('');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: cols * (+w + 8), height: 400 } });
await p.setContent(`<style>body{margin:0;display:grid;grid-template-columns:repeat(${cols},${w}px);gap:8px;font:12px sans-serif;background:#888}figure{margin:0}img{width:${w}px;display:block}</style>${cells}`);
await p.waitForTimeout(300); await p.screenshot({ path: out, fullPage: true }); await b.close();
