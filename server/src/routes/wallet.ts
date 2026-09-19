import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { adminOnly } from '../middleware/adminOnly';
import { env } from '../config/env';
import * as walletService from '../services/walletService';
import * as paymongoService from '../services/paymongoService';
import * as manualTopUpService from '../services/manualTopUpService';
import * as cashoutService from '../services/cashoutService';

const router = Router();

const manualMode = () => env.PAYMENT_MODE === 'MANUAL';

/** QR Ph is PayMongo-only. Under MANUAL there is no PayMongo account to generate one. */
function refuseQrPhInManualMode(res: Response): boolean {
  if (!manualMode()) return false;
  res.status(409).json({
    message:
      'QR Ph is unavailable: top-ups are confirmed manually right now. Use POST /api/wallet/top-up.',
    paymentMode: 'MANUAL',
  });
  return true;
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
  res.json(manualTopUpService.paymentOptions());
});

// ─── Top-up ───────────────────────────────────────────────────────────────────
// MANUAL (default): records a pending request and returns payment instructions, with
// checkoutUrl explicitly null. PAYMONGO: the original checkout session, unchanged.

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
  const session = await paymongoService.createTopUpSession(req.user!.userId, parsed.data);
  res.status(201).json(session);
});

// ─── QR Ph (InstaPay / PESONet) ───────────────────────────────────────────────

router.post('/qrph', authenticate, async (req: AuthRequest, res: Response) => {
  if (refuseQrPhInManualMode(res)) return;
  const parsed = paymongoService.qrPhSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: 'Validation error', errors: parsed.error.flatten().fieldErrors });
    return;
  }
  const source = await paymongoService.createQrPhSource(req.user!.userId, parsed.data.amount);
  res.status(201).json(source);
});

router.get('/qrph/:sourceId/status', authenticate, async (req: AuthRequest, res: Response) => {
  if (refuseQrPhInManualMode(res)) return;
  const { sourceId } = req.params;
  const result = await paymongoService.getQrPhSourceStatus(sourceId);
  res.json(result);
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
