import { z } from 'zod';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// Defaults that are published in this repository. Named so the production check below can
// recognise them; see the comment on that check for why they must never run in production.
const DEFAULT_CAMERA_WS_SECRET = 'camera-dev-secret';
const DEFAULT_PYTHON_API_KEY = 'dev-api-key';
const DEFAULT_ADMIN_PASSWORD = 'AdminPassword123!';

const envSchema = z.object({
  PORT: z.coerce.number().default(3001),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  ACCESS_TOKEN_SECRET: z.string().min(16, 'ACCESS_TOKEN_SECRET must be at least 16 chars'),
  REFRESH_TOKEN_SECRET: z.string().min(16, 'REFRESH_TOKEN_SECRET must be at least 16 chars'),
  // How wallet top-ups are paid. MANUAL (owner ruling 2026-09-19,
  // docs/decisions/manual-payments.md): the user sends money by GCash, an admin approves, and
  // only that approval credits the wallet. PAYMONGO (owner ruling 2026-10-22,
  // docs/decisions/paymongo-shared-gateway.md): a checkout through EngiRent's shared gateway,
  // with MANUAL as the fallback whenever the gateway can't take the payment. Going live is
  // this one variable, and it moves real money, so it waits for the owner.
  //
  // The default matters. A default of PAYMONGO would send users to real-money checkouts
  // nobody has switched on.
  PAYMENT_MODE: z.enum(['MANUAL', 'PAYMONGO']).default('MANUAL'),
  // Where the user sends the money under MANUAL, and how long a human takes to confirm it.
  // Shown verbatim to the user, so these are copy, not identifiers. The account name and
  // number live in the gitignored .env, never in the repo.
  PAYMENT_MANUAL_CHANNEL: z.string().default('GCash'),
  PAYMENT_MANUAL_ACCOUNT_NAME: z.string().optional(),
  PAYMENT_MANUAL_ACCOUNT_NUMBER: z.string().optional(),
  PAYMENT_MANUAL_CONFIRM_WINDOW: z.string().default('within 24 hours'),
  // PAYMONGO goes through EngiRent's shared payment gateway (owner ruling 2026-10-22,
  // docs/decisions/paymongo-shared-gateway.md). The gateway on Render is the only thing that
  // holds a PayMongo key; this API holds only the gateway's URL and bearer token. No defaults:
  // PAYMONGO mode refuses to start without them (see superRefine below).
  PAYMENT_GATEWAY_URL: z.string().optional(),
  PAYMENT_GATEWAY_TOKEN: z.string().optional(),
  // The mode the gateway must report on /health before any checkout. Live only, like EngiRent
  // (its ruling D5); a gateway reporting anything else is refused, never used.
  PAYMENT_GATEWAY_MODE: z.enum(['live', 'sandbox']).default('live'),
  PYTHON_SERVER_URL: z.string().url().default('http://localhost:8001'),
  PYTHON_API_KEY: z.string().default(DEFAULT_PYTHON_API_KEY),
  // Comma-separated list of allowed CORS origins (e.g. "https://a.com,https://b.com")
  CLIENT_URL: z.string().default('http://localhost:3000'),
  ADMIN_EMAIL: z.string().email().default('admin@unithrift.edu.ph'),
  ADMIN_PASSWORD: z.string().default(DEFAULT_ADMIN_PASSWORD),
  MAX_FILE_SIZE_MB: z.coerce.number().default(10),
  // Where uploaded images live. 'local' = files on this machine's disk under MEDIA_DIR, served
  // at /media by the API (see utils/storage.ts). 'supabase' is dormant: the project it pointed
  // at was torn down, so it is only here so switching back is one variable, not a rewrite.
  STORAGE_DRIVER: z.enum(['local', 'supabase']).default('local'),
  MEDIA_DIR: z.string().default(path.resolve(__dirname, '../../uploads')),
  // Supabase Storage (only read when STORAGE_DRIVER=supabase)
  SUPABASE_URL: z.string().url().default('https://placeholder.supabase.co'),
  SUPABASE_SERVICE_KEY: z.string().default('placeholder'),
  SUPABASE_BUCKET: z.string().default('unithriftMedia'),
  // Shared secret for the camera laptop WebSocket connection
  CAMERA_WS_SECRET: z.string().default(DEFAULT_CAMERA_WS_SECRET),
  // Shared secret the kiosk-PC bridge presents on /ws/esp (Authorization: Bearer <secret>).
  // Optional in development so the local API works without a bridge; REQUIRED in production
  // (see superRefine). The board itself never holds it — the bridge does, on the PC.
  ESP_WS_SECRET: z.string().min(16, 'ESP_WS_SECRET must be at least 16 chars').optional(),
}).superRefine((e, ctx) => {
  // A gateway URL, when set, must be https: the bearer token travels with every request.
  // Plain http is allowed only for a localhost gateway outside production (the local fake
  // gateway qa/tests/api-audit/payment-gateway.spec.ts runs against).
  if (e.PAYMENT_GATEWAY_URL) {
    let u: URL | null = null;
    try {
      u = new URL(e.PAYMENT_GATEWAY_URL);
    } catch {
      /* reported below */
    }
    const local = u !== null && ['localhost', '127.0.0.1'].includes(u.hostname);
    if (!u || !(u.protocol === 'https:' || (local && u.protocol === 'http:' && e.NODE_ENV !== 'production'))) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['PAYMENT_GATEWAY_URL'],
        message: 'PAYMENT_GATEWAY_URL must be an https URL (http only for a localhost gateway outside production)',
      });
    }
  }
  if (e.PAYMENT_MODE === 'PAYMONGO') {
    if (!e.PAYMENT_GATEWAY_URL) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['PAYMENT_GATEWAY_URL'],
        message: 'PAYMENT_GATEWAY_URL is required when PAYMENT_MODE=PAYMONGO',
      });
    }
    // Same floor as the gateway's own check (EngiRent payment_gateway/src/config.ts): the
    // token is the only thing protecting the gateway's public URL.
    if (!e.PAYMENT_GATEWAY_TOKEN || e.PAYMENT_GATEWAY_TOKEN.length < 32) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['PAYMENT_GATEWAY_TOKEN'],
        message: 'PAYMENT_GATEWAY_TOKEN (at least 32 chars) is required when PAYMENT_MODE=PAYMONGO',
      });
    }
  }

  /*
   * Production refuses to boot on a PUBLIC default secret.
   *
   * Four settings above default to values that are written into this repository. In
   * development that is a convenience; on a server reachable from the internet it is a hole,
   * for exactly the reason the PayMongo placeholder was one (a secret everyone can read is not
   * a secret):
   *   CAMERA_WS_SECRET  — anyone can open /ws/camera and feed the API forged capture images
   *   PYTHON_API_KEY    — anyone who can reach the classifier can call it as the API
   *   ADMIN_PASSWORD    — the first seed creates the admin account with this password
   *   ESP_WS_SECRET     — anyone can open /ws/esp as Kiosk-1, evict the real bridge from
   *                       espConnections, and receive the UNLOCK_SLOT commands meant for it
   * Fail loudly at boot rather than run exposed and find out later.
   */
  if (e.NODE_ENV === 'production') {
    const need = (key: string, ok: boolean, why: string) => {
      if (!ok) ctx.addIssue({ code: z.ZodIssueCode.custom, path: [key], message: `${key} ${why}` });
    };
    need('CAMERA_WS_SECRET', e.CAMERA_WS_SECRET !== DEFAULT_CAMERA_WS_SECRET && e.CAMERA_WS_SECRET.length >= 16,
      'must be set to a private value of at least 16 chars in production (the default is public)');
    need('PYTHON_API_KEY', e.PYTHON_API_KEY !== DEFAULT_PYTHON_API_KEY && e.PYTHON_API_KEY.length >= 16,
      'must be set to a private value of at least 16 chars in production (the default is public)');
    need('ADMIN_PASSWORD', e.ADMIN_PASSWORD !== DEFAULT_ADMIN_PASSWORD && e.ADMIN_PASSWORD.length >= 12,
      'must be set to a private value of at least 12 chars in production (the default is public)');
    need('ESP_WS_SECRET', !!e.ESP_WS_SECRET,
      'is required in production — /ws/esp is unauthenticated without it');
  }
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
