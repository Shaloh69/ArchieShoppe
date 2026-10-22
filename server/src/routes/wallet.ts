import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { adminOnly } from '../middleware/adminOnly';
import { env } from '../config/env';
import { prisma } from '../config/db';
import * as walletService from '../services/walletService';
import * as paymongoService from '../services/paymongoService';
import * as manualTopUpService from '../services/manualTopUpService';
import * as cashoutService from '../services/cashoutService';
import { gatewayActive, gatewayConfigured, gatewayStatus, wake } from '../services/paymentGateway';

const router = Router();

const manualMode = () => env.PAYMENT_MODE === 'MANUAL';

/**
 * The separate QR Ph flow is refused in every mode now. Under MANUAL there is no PayMongo at
 * all; under PAYMONGO, QR Ph is one of the methods on the shared gateway's checkout page (the
 * gateway has no payment-intent route, and this API holds no PayMongo key).
 * docs/decisions/paymongo-shared-gateway.md.
 */
function refuseQrPh(res: Response): void {
  res.status(409).json({
    message: manualMode()
      ? 'QR Ph is unavailable: top-ups are confirmed manually right now. Use POST /api/wallet/top-up.'
      : 'QR Ph is offered on the PayMongo checkout page. Use POST /api/wallet/top-up.',
    paymentMode: env.PAYMENT_MODE,
  });
}

router.get('/balance', authenticate, async (req: AuthRequest, res: Response) => {
  const balance = await walletService.getBalance(req.user!.userId);
  res.json({ balance });
});

router.get('/transactions', authenticate, async (req: AuthRequest, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const result = await walletService.getTransactions(req.user!.userId, page, limit);
  res.json(result);
});

// ─── How to pay ───────────────────────────────────────────────────────────────
// Lets the wallet page show the right flow, and where to send the money, BEFORE the user
// commits to a request. Authenticated: the account number is for users, not the internet.

router.get('/payment-options', authenticate, async (_req: AuthRequest, res: Response) => {
  // A top-up is likely: wake the gateway now (free Render sleeps after 15 min, ~1 min to
  // wake) so it is up by the time the user taps Top up. Fire-and-forget, as EngiRent does.
  wake();
  // Additive, read-only (CLAUDE.md §2 carve-out): whether new top-ups go to the gateway.
  res.json({ ...manualTopUpService.paymentOptions(), gatewayActive: gatewayActive() });
});

// ─── Top-up ───────────────────────────────────────────────────────────────────
// MANUAL (default): records a pending request and returns payment instructions, with
// checkoutUrl explicitly null. PAYMONGO: a checkout on EngiRent's shared gateway, or, while
// the gateway is waking, 503 PAYMENT_SERVICE_WAKING (no row; retry), or, when the gateway
// can't take it, the manual request with `fallback: true` (EngiRent's go-live rule: the user
// always has a way to pay). docs/decisions/paymongo-shared-gateway.md.

router.post('/top-up', authenticate, async (req: AuthRequest, res: Response) => {
  if (manualMode()) {
    const manual = manualTopUpService.manualTopUpSchema.safeParse(req.body);
    if (!manual.success) {
      res.status(400).json({ message: 'Validation error', errors: manual.error.flatten().fieldErrors });
      return;
    }
    const request = await manualTopUpService.createManualTopUp(req.user!.userId, manual.data.amount);
    res.status(201).json(request);
    return;
  }

  const parsed = paymongoService.topUpSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: 'Validation error', errors: parsed.error.flatten().fieldErrors });
    return;
  }
  const outcome = await paymongoService.startGatewayTopUp(req.user!.userId, parsed.data);
  if (outcome.kind === 'checkout') {
    res.status(201).json(outcome.body);
    return;
  }
  if (outcome.kind === 'waking') {
    res.status(503).json({
      code: 'PAYMENT_SERVICE_WAKING',
      message: outcome.message,
      retryAfterSeconds: 10,
      paymentMode: 'PAYMONGO',
    });
    return;
  }
  const request = await manualTopUpService.createManualTopUp(req.user!.userId, parsed.data.amount);
  res.status(201).json({ ...request, fallback: true });
});

// One of the caller's own top-ups, for the shop's "Confirming…" screen after PayMongo sends
// the user back. Read-only; the poller is what changes it.
router.get('/top-ups/:id', authenticate, async (req: AuthRequest, res: Response) => {
  res.json(await paymongoService.getMyTopUp(req.user!.userId, req.params.id));
});

// ─── QR Ph (InstaPay / PESONet) ───────────────────────────────────────────────

router.post('/qrph', authenticate, async (_req: AuthRequest, res: Response) => {
  refuseQrPh(res);
});

router.get('/qrph/:sourceId/status', authenticate, async (_req: AuthRequest, res: Response) => {
  refuseQrPh(res);
});

// ─── Payment history ──────────────────────────────────────────────────────────

router.get('/payments', authenticate, async (req: AuthRequest, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const result = await paymongoService.getPaymentHistory(req.user!.userId, page, limit);
  res.json(result);
});

// ─── Manual top-up queue (admin) ──────────────────────────────────────────────
// Same approve/deny shape as /api/cashouts, the repo's existing admin money queue.
// Approving is the ONLY thing that credits a manual top-up, so it is ADMIN-only, and the
// service makes it exactly-once (see decideManualTopUp).

const adminNotesOf = (body: unknown): string | undefined => {
  const v = (body as { adminNotes?: unknown } | undefined)?.adminNotes;
  return typeof v === 'string' && v.trim() ? v.trim().slice(0, 500) : undefined;
};

router.get('/admin/top-ups', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  const result = await manualTopUpService.listManualTopUps({
    status: status && ['pending', 'paid', 'rejected'].includes(status) ? status : undefined,
    page: Number(req.query.page) || 1,
    limit: Number(req.query.limit) || 20,
  });
  res.json(result);
});

// The admin "Payment service" card: mode, whether the gateway answered last time, and the
// gateway top-ups that need a person (PayMongo said paid for a different amount, or the
// poller stopped looking after 24 h). Read-only.
router.get('/admin/payment-service', authenticate, adminOnly, async (_req: AuthRequest, res: Response) => {
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [pending, review, stale] = await Promise.all([
    prisma.paymongoPayment.count({ where: { paymentMethod: 'gateway', status: 'pending' } }),
    prisma.paymongoPayment.count({ where: { paymentMethod: 'gateway', status: 'review' } }),
    prisma.paymongoPayment.count({ where: { paymentMethod: 'gateway', status: 'pending', createdAt: { lt: dayAgo } } }),
  ]);
  res.json({ paymentMode: env.PAYMENT_MODE, gateway: gatewayStatus(), topUps: { pending, review, stale } });
});

// Ask PayMongo (through the gateway) about one gateway top-up NOW. The poller slows to every
// 5 min after 2 h and stops after 24 h; this is how an admin answers "I paid but nothing
// showed up" without waiting. It credits only through confirmGatewayTopUp, the same
// exactly-once rule as the poller, so racing it against the poller (or itself) is safe.
router.post('/admin/top-ups/:id/recheck', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  if (!gatewayConfigured()) {
    res.status(409).json({ message: 'No payment gateway is configured on this server.' });
    return;
  }
  const row = await prisma.paymongoPayment.findUnique({ where: { id: req.params.id } });
  if (!row || row.paymentMethod !== paymongoService.GATEWAY_METHOD) {
    res.status(404).json({ message: 'Gateway top-up not found' });
    return;
  }
  if (row.status !== 'pending') {
    res.json({ outcome: 'already', status: row.status });
    return;
  }
  const outcome = await paymongoService.confirmGatewayTopUp(row);
  const after = await prisma.paymongoPayment.findUniqueOrThrow({ where: { id: row.id } });
  res.json({ outcome, status: after.status });
});

router.post('/admin/top-ups/:id/approve', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const request = await manualTopUpService.decideManualTopUp(
    req.params.id, req.user!.userId, 'approve', adminNotesOf(req.body),
  );
  res.json({ request });
});

router.post('/admin/top-ups/:id/reject', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const request = await manualTopUpService.decideManualTopUp(
    req.params.id, req.user!.userId, 'reject', adminNotesOf(req.body),
  );
  res.json({ request });
});

// ─── Cashout ──────────────────────────────────────────────────────────────────

router.post('/cashout', authenticate, async (req: AuthRequest, res: Response) => {
  const parsed = cashoutService.cashoutRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: 'Validation error', errors: parsed.error.flatten().fieldErrors });
    return;
  }
  const request = await cashoutService.requestCashout(req.user!.userId, parsed.data);
  res.status(201).json({ request });
});

router.get('/cashouts', authenticate, async (req: AuthRequest, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const result = await cashoutService.listMyCashouts(req.user!.userId, { page, limit });
  res.json(result);
});

export default router;
