import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { PNG } = createRequire(import.meta.url)('pngjs');
const files = execFileSync('git', ['diff', '--name-only', '--', ...process.argv.slice(2)], { encoding: 'utf8' }).trim().split('\n').filter(Boolean);
for (const f of files) {
  const a = PNG.sync.read(execFileSync('git', ['show', `HEAD:${f}`], { maxBuffer: 1 << 28 }));
  const b = PNG.sync.read(readFileSync(f));
  if (a.width !== b.width || a.height !== b.height) { console.log(`${f.split('/').pop()}  SIZE ${a.width}x${a.height} -> ${b.width}x${b.height}`); continue; }
  let n = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let i = 0; i < a.data.length; i += 4) {
    if (Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i+1] - b.data[i+1]) + Math.abs(a.data[i+2] - b.data[i+2]) > 30) {
      n++; const p = i / 4, x = p % a.width, y = (p / a.width) | 0; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
  }
  console.log(`${f.split('/').pop()}  ${n} px (${(100 * n / (a.width * a.height)).toFixed(3)}%)${n ? ` box ${x0},${y0}-${x1},${y1}` : ''}`);
}
