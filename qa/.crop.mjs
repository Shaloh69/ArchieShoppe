import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { PNG } = createRequire(import.meta.url)('pngjs');
const [src, out, x, y, w, h] = process.argv.slice(2);
const a = PNG.sync.read(readFileSync(src)); const b = new PNG({ width: +w, height: +h });
PNG.bitblt(a, b, +x, +y, +w, +h, 0, 0); writeFileSync(out, PNG.sync.write(b));
