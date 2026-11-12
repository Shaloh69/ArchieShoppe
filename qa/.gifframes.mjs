// Untracked helper: draw an animated GIF's frames into one labelled sheet with their real timing (the GIF's own frame
// durations), the GIF counterpart of qa/.frames.mjs. Chromium's ImageDecoder decodes it; ffmpeg is not installed.
// Usage: node qa/.gifframes.mjs <gif-url> <out.png> [frames=12] [cols=4] [cellWidth=400] [endS=0 (whole)] [startS=0]
import { chromium } from '@playwright/test';
const [url, out, n = '12', cols = '4', cw = '400', maxS = '0', startS = '0'] = process.argv.slice(2);
const res = await fetch(url);
if (!res.ok) throw new Error(`fetch ${res.status}`);
const b64 = Buffer.from(await res.arrayBuffer()).toString('base64');
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 2000, height: 2000 } });
// ImageDecoder exists only in a secure context: serve the blank page from a routed https origin.
await p.route('https://frames.local/', (r) => r.fulfill({ contentType: 'text/html', body: '<body style="margin:0;background:#fff"></body>' }));
await p.goto('https://frames.local/');
const dims = await p.evaluate(
  async ({ b64, n, cols, cw, maxS, startS }) => {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const dec = new ImageDecoder({ data: bytes, type: 'image/gif' });
    await dec.tracks.ready;
    const count = dec.tracks.selectedTrack.frameCount;
    // every frame's start time, from the GIF's own durations
    const frames = [];
    let t = 0;
    for (let i = 0; i < count; i++) {
      const { image } = await dec.decode({ frameIndex: i });
      frames.push({ i, t, d: image.duration / 1e6 });
      t += image.duration / 1e6;
      image.close();
    }
    const total = maxS > 0 ? Math.min(maxS, t) : t;
    const first = (await dec.decode({ frameIndex: 0 })).image;
    const ch = Math.round((cw * first.displayHeight) / first.displayWidth);
    const vw = first.displayWidth, vh = first.displayHeight;
    first.close();
    const rows = Math.ceil(n / cols);
    const c = document.createElement('canvas');
    c.width = cw * cols;
    c.height = (ch + 22) * rows;
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    for (let k = 0; k < n; k++) {
      const at = startS + ((total - startS) * k) / n;
      const f = [...frames].reverse().find((x) => x.t <= at + 1e-6) ?? frames[0];
      const { image } = await dec.decode({ frameIndex: f.i });
      const x = (k % cols) * cw;
      const y = Math.floor(k / cols) * (ch + 22);
      g.drawImage(image, x, y + 22, cw, ch);
      image.close();
      g.fillStyle = '#000';
      g.font = '14px sans-serif';
      g.fillText(`${at.toFixed(2)} s`, x + 6, y + 16);
    }
    c.id = 'sheet';
    document.body.append(c);
    return { d: total, frames: count, w: c.width, h: c.height, vw, vh };
  },
  { b64, n: Number(n), cols: Number(cols), cw: Number(cw), maxS: Number(maxS), startS: Number(startS) },
);
await p.locator('#sheet').screenshot({ path: out });
console.log(JSON.stringify(dims));
await b.close();
