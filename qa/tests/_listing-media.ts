import { deflateSync } from 'node:zlib';

/**
 * Listing photos for tests (Phase 5E E11.3, docs/decisions/listing-photos-video.md).
 *
 * Owner 2026-11-07: "Images should be mandatory, at least 3. Video is only optional." So POST /api/items refuses a listing with
 * fewer than three photos, and every test that lists an item goes through `withPhotos()` here (one place) instead of
 * building its own multipart body.
 */

export type UploadFile = { name: string; mimeType: string; buffer: Buffer };

/** Warm, distinct swatches so a gallery built from these shows three different, recognisable slides. */
const SWATCHES: [number, number, number][] = [
  [169, 113, 74], // terracotta
  [92, 122, 75], // sage
  [90, 122, 140], // teal
  [192, 138, 62], // amber
  [166, 67, 46], // brick
  [107, 99, 85], // ink-muted
  [217, 185, 148], // sand
  [46, 42, 36], // ink
  [239, 230, 216], // canvas
];

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

/** A real, valid PNG: `size` x `size`, one solid colour with a lighter band so slides are told apart by more than hue. */
export function swatchPng(index: number, size = 48): Buffer {
  const [r, g, b] = SWATCHES[index % SWATCHES.length];
  const rows: Buffer[] = [];
  for (let y = 0; y < size; y++) {
    const row = Buffer.alloc(1 + size * 3);
    const band = y > size * 0.6 && y < size * 0.75;
    for (let x = 0; x < size; x++) {
      row[1 + x * 3] = band ? Math.min(255, r + 60) : r;
      row[2 + x * 3] = band ? Math.min(255, g + 60) : g;
      row[3 + x * 3] = band ? Math.min(255, b + 60) : b;
    }
    rows.push(row);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // truecolour RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(Buffer.concat(rows))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** `count` listing photos as upload files (photo-1.png ...). */
export function listingPhotos(count = 3, start = 0): UploadFile[] {
  return Array.from({ length: count }, (_, i) => ({
    name: `photo-${start + i + 1}.png`,
    mimeType: 'image/png',
    buffer: swatchPng(start + i),
  }));
}

/**
 * A tiny byte string labelled as a video. The API stores videos without decoding them (like refund evidence), so the bytes only
 * have to carry the right type; tests that PLAY a video use a real clip instead.
 */
export function fakeVideo(mimeType = 'video/mp4', bytes = 2048): UploadFile {
  const ext = mimeType === 'video/webm' ? 'webm' : mimeType === 'video/quicktime' ? 'mov' : 'mp4';
  return { name: `clip.${ext}`, mimeType, buffer: Buffer.alloc(bytes, 7) };
}

const toFile = (f: UploadFile) => new File([new Uint8Array(f.buffer)], f.name, { type: f.mimeType });

/**
 * The multipart body for POST /api/items: the given fields (usually `{ data: JSON.stringify(...) }`, optionally a legacy single
 * `image`), plus `photos` listing photos as repeated `images` fields (default 3, the minimum) and an optional `video`.
 * Returns a FormData, which Playwright's `multipart` option accepts (repeated field names need it).
 */
export function withPhotos(
  fields: Record<string, string | number | boolean | UploadFile>,
  opts: { photos?: number | UploadFile[]; video?: UploadFile } = {},
): FormData {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) {
    if (v && typeof v === 'object') form.append(k, toFile(v));
    else form.append(k, String(v));
  }
  const photos = Array.isArray(opts.photos) ? opts.photos : listingPhotos(opts.photos ?? 3);
  for (const p of photos) form.append('images', toFile(p));
  if (opts.video) form.append('video', toFile(opts.video));
  return form;
}

/** For tests that build their own FormData and `fetch` it: append the minimum three listing photos (or `count`). */
export function appendPhotos(form: FormData, count = 3): FormData {
  for (const p of listingPhotos(count)) form.append('images', toFile(p));
  return form;
}
