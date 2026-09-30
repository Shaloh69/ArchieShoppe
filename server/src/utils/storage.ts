import fs from 'fs/promises';
import path from 'path';
import { env } from '../config/env';
import { supabase } from '../config/supabase';

/**
 * Where uploaded media lives.
 *
 * The Supabase project this used to write to was torn down with the rest of the old cloud
 * stack (Phase 6 §6.2 — "either provision a new bucket or switch uploads to the local
 * volume; not deciding is not an option, image upload fails at runtime either way").
 * EcoCharge made the same call on the same server after also scrapping Supabase: files on
 * the server's own disk, served by the API. STORAGE_DRIVER=supabase remains as a dormant
 * alternative, like PAYMENT_MODE=PAYMONGO — nothing deletes it, nothing uses it by default.
 *
 * The URL that comes back is stored in the database, so for the local driver it is RELATIVE
 * (`/media/items/abc.jpg`), never an absolute one. The public hostname is a Cloudflare quick
 * tunnel that changes whenever cloudflared restarts; an absolute URL baked into every item row
 * would go dead on the next restart. A relative one resolves against whatever origin the
 * browser is already on, and each Next app proxies `/media/*` to this API.
 */
export const MEDIA_URL_PREFIX = '/media';

/** Resolve `name` under MEDIA_DIR and refuse anything that would escape it. */
function resolveInside(root: string, name: string): string {
  const base = path.resolve(root);
  const target = path.resolve(base, name);
  if (target !== base && !target.startsWith(base + path.sep)) {
    throw new Error(`Refusing to write outside the media directory: ${name}`);
  }
  return target;
}

/**
 * Store `data` under `name` (e.g. `items/ab12.jpg`) and return the URL to keep in the database.
 * `name` must be server-generated — callers build it from random bytes and a fixed folder, never
 * from user input; resolveInside() is the backstop, not the plan.
 */
export async function saveMedia(name: string, data: Buffer, contentType: string): Promise<string> {
  if (env.STORAGE_DRIVER === 'supabase') {
    const { error } = await supabase.storage
      .from(env.SUPABASE_BUCKET)
      .upload(name, data, { contentType, upsert: false });
    if (error) throw new Error(`Supabase upload failed: ${error.message}`);
    return supabase.storage.from(env.SUPABASE_BUCKET).getPublicUrl(name).data.publicUrl;
  }

  const target = resolveInside(env.MEDIA_DIR, name);
  await fs.mkdir(path.dirname(target), { recursive: true });
  // 'wx': fail rather than overwrite. Names are random, so a collision means something is wrong.
  await fs.writeFile(target, data, { flag: 'wx' });
  return `${MEDIA_URL_PREFIX}/${name.split(path.sep).join('/')}`;
}
