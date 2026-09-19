import { z } from 'zod';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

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
  PYTHON_API_KEY: z.string().default('dev-api-key'),
  // Comma-separated list of allowed CORS origins (e.g. "https://a.com,https://b.com")
  CLIENT_URL: z.string().default('http://localhost:3000'),
  ADMIN_EMAIL: z.string().email().default('admin@unithrift.edu.ph'),
  ADMIN_PASSWORD: z.string().default('AdminPassword123!'),
  MAX_FILE_SIZE_MB: z.coerce.number().default(10),
  // Supabase Storage
  SUPABASE_URL: z.string().url().default('https://placeholder.supabase.co'),
  SUPABASE_SERVICE_KEY: z.string().default('placeholder'),
  SUPABASE_BUCKET: z.string().default('unithriftMedia'),
  // Shared secret for the camera laptop WebSocket connection
  CAMERA_WS_SECRET: z.string().default('camera-dev-secret'),
}).superRefine((e, ctx) => {
  if (e.PAYMENT_MODE !== 'PAYMONGO') return;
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
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
