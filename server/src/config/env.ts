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
  // How wallet top-ups are paid. Owner ruling 2026-09-19 (docs/decisions/manual-payments.md):
  // MANUAL until a PayMongo key exists. The user sends money out of band (GCash), an admin
  // checks the GCash inbox and approves the request, and only that approval credits the
  // wallet. The PayMongo path is dormant, not deleted — switching back is this one variable.
  //
  // The default matters. A default of PAYMONGO would keep sending users to a checkout that
  // cannot complete, for money that actually moves by hand.
  PAYMENT_MODE: z.enum(['MANUAL', 'PAYMONGO']).default('MANUAL'),
  // Where the user sends the money under MANUAL, and how long a human takes to confirm it.
  // Shown verbatim to the user, so these are copy, not identifiers. The account name and
  // number live in the gitignored .env, never in the repo.
  PAYMENT_MANUAL_CHANNEL: z.string().default('GCash'),
  PAYMENT_MANUAL_ACCOUNT_NAME: z.string().optional(),
  PAYMENT_MANUAL_ACCOUNT_NUMBER: z.string().optional(),
  PAYMENT_MANUAL_CONFIRM_WINDOW: z.string().default('within 24 hours'),
  // No defaults. These used to default to 'sk_test_placeholder' / 'whsec_placeholder', and a
  // PUBLIC webhook secret means anyone can sign a forged "payment.paid" event and credit a
  // wallet. PAYMONGO mode now refuses to start without real values (see superRefine below).
  PAYMONGO_SECRET_KEY: z.string().optional(),
  PAYMONGO_WEBHOOK_SECRET: z.string().optional(),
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
  if (e.PAYMENT_MODE === 'PAYMONGO') {
    for (const key of ['PAYMONGO_SECRET_KEY', 'PAYMONGO_WEBHOOK_SECRET'] as const) {
      const v = e[key];
      if (!v || v.includes('placeholder') || v.endsWith('_xxx')) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [key],
          message: `${key} must be a real value when PAYMENT_MODE=PAYMONGO`,
        });
      }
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
