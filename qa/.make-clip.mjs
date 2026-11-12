import { chromium } from '@playwright/test';
import { mkdirSync, renameSync, readdirSync, statSync } from 'node:fs';
const out = 'C:/Users/Shaloh/AppData/Local/Temp/claude/774739f9f5b1bbbe/bcc198ee-d433-4e4a-8205-ec2e6178d9b3/scratchpad/clip';
mkdirSync(out, { recursive: true });
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 360, height: 480 }, recordVideo: { dir: out, size: { width: 360, height: 480 } } });
const p = await ctx.newPage();
await p.setContent(`<body style="margin:0;background:#efe6d8;display:grid;place-items:center;height:100vh;font:600 22px system-ui;color:#2e2a24">
<div style="display:grid;gap:18px;justify-items:center"><div id=b style="width:150px;height:200px;border-radius:14px;background:#a9714a;box-shadow:0 8px 24px #0003"></div><div>Turning the item</div></div>
<style>#b{animation:t 3s ease-in-out infinite}@keyframes t{0%{transform:rotateY(0)}50%{transform:rotateY(180deg);background:#5c7a4b}100%{transform:rotateY(360deg)}}</style></body>`);
await p.waitForTimeout(3200);
await ctx.close(); await b.close();
for (const f of readdirSync(out)) console.log(f, statSync(out + '/' + f).size);
