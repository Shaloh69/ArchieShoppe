// Untracked helper: draw a video's frames into one labelled sheet (a motion reference is a frame strip with timing).
// Usage: node qa/.frames.mjs <video-url> <out.png> [frames=12] [cols=4] [cellWidth=400] [endS=0 (whole)] [startS=0]
// ffmpeg is not installed on this machine; the browser decodes the video and steps currentTime instead.
import { chromium } from '@playwright/test';
const [url, out, n = '12', cols = '4', cw = '400', maxS = '0', startS = '0'] = process.argv.slice(2);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 2000, height: 2000 } });
await p.setContent('<body style="margin:0;background:#fff"></body>');
const dims = await p.evaluate(
  async ({ url, n, cols, cw, maxS, startS }) => {
    const v = document.createElement('video');
    // no crossOrigin: some hosts send no CORS headers; a tainted canvas still screenshots fine
    v.muted = true;
    v.src = url;
    document.body.append(v);
    await new Promise((r, j) => { v.onloadeddata = r; v.onerror = () => j(new Error('video failed')); });
    const d = maxS > 0 ? Math.min(maxS, v.duration) : v.duration;
    const ch = Math.round((cw * v.videoHeight) / v.videoWidth);
    const rows = Math.ceil(n / cols);
    const c = document.createElement('canvas');
    c.width = cw * cols;
    c.height = (ch + 22) * rows;
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < n; i++) {
      const t = startS + ((d - startS) * i) / n;
      v.currentTime = t;
      await new Promise((r) => (v.onseeked = r));
      const x = (i % cols) * cw;
      const y = Math.floor(i / cols) * (ch + 22);
      g.drawImage(v, x, y + 22, cw, ch);
      g.fillStyle = '#000';
      g.font = '14px sans-serif';
      g.fillText(`${t.toFixed(2)} s`, x + 6, y + 16);
    }
    v.remove();
    c.id = 'sheet';
    document.body.append(c);
    return { d, w: c.width, h: c.height, vw: v.videoWidth, vh: v.videoHeight };
  },
  { url, n: Number(n), cols: Number(cols), cw: Number(cw), maxS: Number(maxS), startS: Number(startS) },
);
await p.locator('#sheet').screenshot({ path: out });
console.log(JSON.stringify(dims));
await b.close();
