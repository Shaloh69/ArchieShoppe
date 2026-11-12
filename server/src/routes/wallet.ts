import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { adminOnly } from '../middleware/adminOnly';
import { notify } from '../services/notificationService';
import * as walletService from '../services/walletService';
import * as manualTopUpService from '../services/manualTopUpService';
import * as cashoutService from '../services/cashoutService';

const router = Router();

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
  res.json(await manualTopUpService.paymentOptions());
});

// ─── Top-up ───────────────────────────────────────────────────────────────────
// Records a pending request and returns payment instructions (checkoutUrl explicitly null).
// Only an admin's approval credits the wallet. There is no PayMongo path (owner ruling
// 2026-10-26, docs/decisions/manual-money-only.md); the QR Ph routes are gone with it.

router.post('/top-up', authenticate, async (req: AuthRequest, res: Response) => {
  const manual = manualTopUpService.manualTopUpSchema.safeParse(req.body);
  if (!manual.success) {
    res.status(400).json({ message: 'Validation error', errors: manual.error.flatten().fieldErrors });
    return;
  }
  const request = await manualTopUpService.createManualTopUp(req.user!.userId, manual.data.amount);
  res.status(201).json(request);
});

// ─── Payment history ──────────────────────────────────────────────────────────

router.get('/payments', authenticate, async (req: AuthRequest, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const result = await manualTopUpService.getPaymentHistory(req.user!.userId, page, limit);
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
  await notify({ userId: request.userId, kind: 'TOPUP_DECIDED',
    title: 'Top-up approved',
    body: `₱${Number(request.amount).toFixed(2)} was added to your wallet.`,
    href: '/wallet' });
  res.json({ request });
});

router.post('/admin/top-ups/:id/reject', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const request = await manualTopUpService.decideManualTopUp(
    req.params.id, req.user!.userId, 'reject', adminNotesOf(req.body),
  );
  await notify({ userId: request.userId, kind: 'TOPUP_DECIDED',
    title: 'Top-up rejected',
    // Phase 5E E11.2: the admin's reason reaches the payer.
    body: `Your top-up of ₱${Number(request.amount).toFixed(2)} was not accepted.${request.adminNotes ? ` Reason: ${request.adminNotes}` : ''} Your wallet was not changed.`,
    href: '/wallet' });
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

router.post('/cashout/:id/cancel', authenticate, async (req: AuthRequest, res: Response) => {
  res.json({ request: await cashoutService.cancelCashout(req.params.id, req.user!.userId) });
});

router.post('/top-up/:id/cancel', authenticate, async (req: AuthRequest, res: Response) => {
  res.json(await manualTopUpService.cancelManualTopUp(req.params.id, req.user!.userId));
});

router.get('/cashouts', authenticate, async (req: AuthRequest, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const result = await cashoutService.listMyCashouts(req.user!.userId, { page, limit });
  res.json(result);
});

export default router;
