import './config/env'; // validate env first
import 'express-async-errors'; // patches Express 4 to forward async rejections to errorHandler
import http from 'http';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { log } from './utils/logger';
import { runMigrations, runSeed, warmPythonServer } from './startup';
import { initWebSocketServer } from './ws/wsServer';
import { startHoldReleaseCron } from './cron/holdRelease';
import { startSubscriptionExpiryCron } from './cron/subscriptionExpiry';
import { MEDIA_URL_PREFIX } from './utils/storage';

import authRoutes from './routes/auth';
import itemRoutes from './routes/items';
import walletRoutes from './routes/wallet';
import orderRoutes from './routes/orders';
import lockerRoutes from './routes/lockers';
import refundRoutes from './routes/refunds';
import subscriptionRoutes from './routes/subscriptions';
import sellerRoutes from './routes/seller';
import penaltyRoutes from './routes/penalties';
import openingRoutes from './routes/openings';
import stockRoutes from './routes/stock';
import paymentRoutes from './routes/payments';
import chatRoutes from './routes/chat';
import userRoutes from './routes/users';
import reportRoutes from './routes/reports';
import configRoutes from './routes/config';
import wishlistRoutes from './routes/wishlist';
import reviewRoutes from './routes/reviews';
import cashoutRoutes from './routes/cashouts';
import kioskAdSlideRoutes from './routes/kioskAdSlides';
import notificationRoutes from './routes/notifications';
import verificationRoutes from './routes/verification';
import problemReportRoutes from './routes/problemReports';

const app = express();

// One reverse proxy sits in front of this API (each Next app's rewrite to /api, /ws, /media),
// so trust exactly one hop when deriving the client IP for rate limiting.
app.set('trust proxy', 1);

// Security
app.use(helmet());

// CLIENT_URL is comma-separated — split into array for multi-app CORS support
const allowedOrigins = env.CLIENT_URL.split(',')
  .map((o) => o.trim())
  .filter(Boolean);
app.use(
  cors({
    origin: (origin, cb) => {
      // Server-to-server requests (no Origin) and listed origins get CORS headers.
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      // Anyone else gets NO CORS headers — but is not rejected with an error. This used to
      // `cb(new Error(...))`, which turns into a 500 for the whole request. Behind the same-origin
      // proxy that is fatal: the browser's Origin is the current Cloudflare quick-tunnel hostname,
      // which changes on every restart and can never be in a static allowlist, so EVERY browser
      // request through the tunnel — even GET /api/health — failed. (Found by probing with a
      // tunnel-style Origin header; a probe without one, e.g. Node's fetch, passes and hides it.)
      //
      // Withholding the headers is the standard CORS behaviour and is what actually protects
      // users: the browser refuses to expose a cross-origin response that lacks them, and it
      // never sends a non-simple request (any with an Authorization header, i.e. every
      // authenticated one) after a preflight that lacks them. Same-origin traffic through the
      // proxy never needed CORS in the first place.
      return cb(null, false);
    },
    credentials: true,
  }),
);

// No webhook routes: PayMongo was removed entirely (owner ruling 2026-10-26,
// docs/decisions/manual-money-only.md). Money moves only by admin approval.

// Color-coded HTTP request logger
app.use((req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  // Skip noisy heartbeat polling and health checks from the log
  const skip = req.path === '/api/health' || req.path === '/api/lockers';
  if (!skip) log.api.req(req.method, req.path, realClientIp(req));
  res.on('finish', () => {
    if (!skip) log.api.res(req.method, req.path, res.statusCode, Date.now() - start);
  });
  next();
});
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

/**
 * Test-only rate-limit bypass (Phase 0 §0.2).
 *
 * The API audit suite makes well over 100 requests in a run and would otherwise spend
 * most of it asserting against 429s from its own limiter. This bypass is deliberately
 * impossible to enable in production: it requires BOTH an explicit opt-in env var AND a
 * non-production NODE_ENV, so setting RATE_LIMIT_DISABLED on the real server does nothing.
 *
 * The limits themselves are verified by qa/tests/api-audit/rate-limit.spec.ts, which is
 * run against a server started WITHOUT this flag — see docs/reports/phase-0-api-audit.md.
 */
const rateLimitBypassed =
  env.NODE_ENV !== 'production' && process.env.RATE_LIMIT_DISABLED === '1';

if (rateLimitBypassed) {
  log.sys.warn('Rate limiting DISABLED (dev only, RATE_LIMIT_DISABLED=1) — never possible in production');
}

// Rate limiting — 100 req / 15 min per IP
//
// keyGenerator: real production incident, found live 2026-10-01 — every request in
// E:\UniThrift\logs\api.log, spanning 40+ minutes and covering both this session's own
// test traffic AND the owner's separate real browser session, logged the SAME req.ip
// (confirmed by grepping the log directly, not assumed). The public topology is
// browser -> Cloudflare edge -> cloudflared quick tunnel -> this app's own Next.js
// rewrite proxy -> here — TWO proxy hops, not the one the `trust proxy: 1` comment above
// accounts for (it only ever considered the Next.js rewrite). Getting the X-Forwarded-For
// hop count exactly right across a chain that includes a Cloudflare tunnel is fragile and
// was wrong in production. `CF-Connecting-IP` sidesteps the whole problem: Cloudflare's
// edge sets it to the real client IP on every request that passes through Cloudflare,
// tunnel or not, and it's a single clean value, not a hop-counted list. Falls back to
// req.ip for local dev, where there's no Cloudflare layer and trust-proxy's own hop count
// (verified correct for that one-hop case) still applies.
function realClientIp(req: Request): string {
  return (req.headers['cf-connecting-ip'] as string | undefined) ?? req.ip ?? 'unknown';
}
//
// /api/health is exempt (client/*/hooks/use-connection-status.ts polls it every 15s on
// EVERY open tab of every app — admin, kiosk, shop — to drive the offline-state banner;
// that alone is ~60 req/15min per tab before counting a single real action). The comment
// in that hook already asserted this exemption; this `skip` is what actually makes it
// true — it previously didn't, so background health polling alone could burn most of the
// budget and make real actions (e.g. the Lockers page's Unlock/Lock) intermittently 429.
// Found by actually exercising the Unlock button against the live server and reading the
// 429 in the browser console, not by code review.
//
// A real, DEPLOYED bug in that fix: this limiter is mounted with
// `app.use('/api/', limiter)`, and Express rewrites `req.path` to be relative to the
// mount point inside middleware mounted that way — so for a request to `/api/health`,
// `req.path` here was actually `/health`, and `req.path === '/api/health'` could never
// match. The exemption was a complete no-op in production the whole time; found live,
// not by re-reading this file, when the owner reported "Login failed / Request failed"
// and `curl -D -` on the real deployment showed `ratelimit-remaining: 0` on `/api/health`
// itself. `req.originalUrl` is mount-point-independent (always the full request path, not
// rewritten by `app.use`), which is what actually makes this resilient to a future remount.
// max was 100 until 2026-10-03: the owner hit "Login failed / Request failed" on a real
// admin session and it turned out to be this limiter, not a timeout or a bug — confirmed
// via the real response (429 in 0.3s, `ratelimit-remaining: 0`), not assumed. One admin
// actively navigating the dashboard (page loads, polling, WS reconnects) can burn through
// 100 req/15min on its own; raised to give genuine single-session headroom while still
// capping abuse.
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: realClientIp,
  skip: (req) => rateLimitBypassed || req.originalUrl.split('?')[0] === '/api/health',
});
app.use('/api/', limiter);

// Stricter limit on auth.
// NOTE: Analyzation.md §7 documents this as 5 req/15min. It is actually 20. The doc is
// wrong, not the code — see docs/reports/phase-0-api-audit.md.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: realClientIp,
  skip: () => rateLimitBypassed,
});
app.use('/api/auth/', authLimiter);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/items', itemRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/lockers', lockerRoutes);
app.use('/api/refunds', refundRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/seller', sellerRoutes);
app.use('/api/penalties', penaltyRoutes);
app.use('/api/openings', openingRoutes);
app.use('/api/stock', stockRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/users', userRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/config', configRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/cashouts', cashoutRoutes);
app.use('/api/kiosk-ad-slides', kioskAdSlideRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/verification', verificationRoutes);
app.use('/api/problem-reports', problemReportRoutes);

// Uploaded images (utils/storage.ts, STORAGE_DRIVER=local). Deliberately outside /api so the
// per-IP API rate limiter does not count every thumbnail on a page. The file names are
// unguessable random hex, so a long immutable cache is safe; dotfiles and directory listings
// are refused. helmet (above) already sends X-Content-Type-Options: nosniff for these.
if (env.STORAGE_DRIVER === 'local') {
  app.use(
    MEDIA_URL_PREFIX,
    express.static(env.MEDIA_DIR, { dotfiles: 'deny', index: false, maxAge: '7d', immutable: true }),
  );
}

// Health check (uptime monitoring + Python warm-up)
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', env: env.NODE_ENV, ts: new Date().toISOString() });
});

// 404 catch-all
app.use((_req, res) => res.status(404).json({ message: 'Route not found' }));

// Error handler (must be last)
app.use(errorHandler);

const server = http.createServer(app);
initWebSocketServer(server);

async function bootstrap() {
  try {
    await runMigrations();
    await runSeed();
    await warmPythonServer(env.PYTHON_SERVER_URL, env.PYTHON_API_KEY);
    startHoldReleaseCron();
    startSubscriptionExpiryCron();

    server.listen(env.PORT, () => {
      log.sys.ok(`UniThrift API listening on port ${env.PORT}  env=${env.NODE_ENV}`);
    });
  } catch (err) {
    log.sys.error('Fatal startup error', err);
    process.exit(1);
  }
}

bootstrap();
