import crypto from 'crypto';
import path from 'path';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/db';
import { env } from '../config/env';
import { createAuditLog } from '../utils/audit';
import { saveMedia } from '../utils/storage';
import { broadcastToAdmins } from '../ws/broadcaster';
import { notify } from './notificationService';
import { creditTopUpInTx } from './manualTopUpService';

/**
 * GCash QR + proof payments (Phase 5E E6, docs/decisions/gcash-qr-and-proofs.md), EngiRent's flow: the platform's GCash QR is
 * shown to the payer, who pays in GCash and then submits the GCash reference number and a screenshot. An admin checks it and
 * accepts (the top-up is credited, or the penalty is marked PAID via GCASH, exactly once) or rejects with a reason (the top-up or
 * penalty stays open, and the payer can submit again). A reference number already used on another payment is flagged, not
 * blocked: the admin decides.
 *
 * The QR, account name and number are kept in platform_configs under `payment_*` keys, which the public GET /api/config leaves
 * out (configService.getAllConfig): they are for signed-in payers, not the internet.
 */

const err = (status: number, message: string) => Object.assign(new Error(message), { status });

export const CONFIG_KEYS = {
  qrUrl: 'payment_gcash_qr_url',
  accountName: 'payment_gcash_account_name',
  accountNumber: 'payment_gcash_account_number',
} as const;

/** GCash reference numbers are 13 digits today; letters and other lengths are accepted so another wallet's receipt still fits. */
export function normalizeReference(raw: string): string {
  return raw.replace(/[\s-]/g, '').toUpperCase();
}

export const proofSchema = z.object({
  gcashReference: z
    .string()
    .transform(normalizeReference)
    .pipe(z.string().regex(/^[A-Z0-9]{6,30}$/, 'Enter the reference number from your GCash receipt (6 to 30 letters or digits)')),
});

export const optionsSchema = z.object({
  accountName: z.string().trim().min(2).max(100).optional(),
  accountNumber: z.string().trim().regex(/^[0-9 +-]{7,20}$/, 'Enter a mobile number').optional(),
});

export const rejectSchema = z.object({ reason: z.string().trim().min(3, 'Say why, so the payer can fix it').max(300) });

const PROOF_TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

async function storeImage(folder: 'proofs' | 'payments', file: { buffer: Buffer; mimetype: string; originalname: string }) {
  const ext = PROOF_TYPES[file.mimetype] ?? (path.extname(file.originalname).slice(1).toLowerCase() || 'jpg');
  return saveMedia(`${folder}/${crypto.randomBytes(12).toString('hex')}.${ext}`, file.buffer, file.mimetype);
}

// ─── Options (the QR) ──────────────────────────────────────────────────────────

/** What a payer needs: the QR, the name and the number. Config overrides the .env account; the QR exists only in config. */
export async function options() {
  const rows = await prisma.platformConfig.findMany({ where: { key: { in: Object.values(CONFIG_KEYS) } } });
  const cfg = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return {
    mode: 'MANUAL' as const,
    channel: env.PAYMENT_MANUAL_CHANNEL,
    accountName: cfg[CONFIG_KEYS.accountName] || env.PAYMENT_MANUAL_ACCOUNT_NAME || null,
    accountNumber: cfg[CONFIG_KEYS.accountNumber] || env.PAYMENT_MANUAL_ACCOUNT_NUMBER || null,
    qrUrl: cfg[CONFIG_KEYS.qrUrl] || null,
    confirmWindow: env.PAYMENT_MANUAL_CONFIRM_WINDOW,
    minAmount: 100,
    maxAmount: 10000,
  };
}

export async function setOptions(
  adminId: string,
  input: z.infer<typeof optionsSchema>,
  qr?: { buffer: Buffer; mimetype: string; originalname: string },
) {
  const writes: { key: string; value: string }[] = [];
  if (input.accountName) writes.push({ key: CONFIG_KEYS.accountName, value: input.accountName });
  if (input.accountNumber) writes.push({ key: CONFIG_KEYS.accountNumber, value: input.accountNumber });
  if (qr) writes.push({ key: CONFIG_KEYS.qrUrl, value: await storeImage('payments', qr) });
  if (writes.length === 0) throw err(400, 'Upload a QR image or change the name or number');
  await prisma.$transaction(
    writes.map((w) => prisma.platformConfig.upsert({ where: { key: w.key }, update: { value: w.value }, create: w })),
  );
  await createAuditLog('ADMIN', adminId, 'payment_options', 'PAYMENT_OPTIONS_UPDATED', {
    fields: writes.map((w) => w.key),
  });
  return options();
}

// ─── Submitting a proof ────────────────────────────────────────────────────────

/** Another payment (a different top-up or penalty) already carries this reference: flag it for the admin. */
async function duplicateOf(reference: string, target: { topUpId?: string; penaltyId?: string }) {
  const other = await prisma.paymentProof.findFirst({
    where: {
      gcashReference: reference,
      // Spelled out with the null case: SQL's NOT (col = x) drops the rows where col is NULL, i.e. every proof of the other kind.
      OR: target.topUpId
        ? [{ topUpId: null }, { topUpId: { not: target.topUpId } }]
        : [{ penaltyId: null }, { penaltyId: { not: target.penaltyId } }],
    },
    orderBy: { createdAt: 'asc' },
    select: { id: true },
  });
  return other?.id ?? null;
}

type ProofFile = { buffer: Buffer; mimetype: string; originalname: string };

export async function submitTopUpProof(userId: string, topUpId: string, reference: string, file: ProofFile) {
  const topUp = await prisma.paymongoPayment.findUnique({ where: { id: topUpId } });
  if (!topUp || topUp.paymentMethod !== 'manual') throw err(404, 'Top-up request not found');
  if (topUp.userId !== userId) throw err(403, 'Access denied');
  if (topUp.status !== 'pending') throw err(409, 'This top-up is no longer waiting for payment');
  return submit({ userId, kind: 'TOPUP', topUpId, amount: topUp.amount, reference, file });
}

export async function submitPenaltyProof(userId: string, penaltyId: string, reference: string, file: ProofFile) {
  const penalty = await prisma.penalty.findUnique({ where: { id: penaltyId } });
  if (!penalty) throw err(404, 'Penalty not found');
  if (penalty.userId !== userId) throw err(403, 'Access denied');
  if (penalty.status !== 'OPEN') throw err(409, 'This penalty is not open');
  return submit({ userId, kind: 'PENALTY', penaltyId, amount: penalty.amount, reference, file });
}

async function submit(p: {
  userId: string;
  kind: 'TOPUP' | 'PENALTY';
  topUpId?: string;
  penaltyId?: string;
  amount: Prisma.Decimal;
  reference: string;
  file: ProofFile;
}) {
  const target = p.topUpId ? { topUpId: p.topUpId } : { penaltyId: p.penaltyId };
  const waiting = await prisma.paymentProof.findFirst({ where: { ...target, status: 'SUBMITTED' }, select: { id: true } });
  if (waiting) throw err(409, 'A proof for this payment is already waiting to be checked');
  const proofUrl = await storeImage('proofs', p.file);
  const dup = await duplicateOf(p.reference, target);
  const proof = await prisma.paymentProof.create({
    data: {
      userId: p.userId,
      kind: p.kind,
      ...target,
      amount: p.amount,
      gcashReference: p.reference,
      proofUrl,
      duplicateOfId: dup,
    },
  });
  await createAuditLog('ORDER', p.userId, proof.id, 'PAYMENT_PROOF_SUBMITTED', {
    kind: p.kind, ...target, reference: p.reference, duplicateOfId: dup,
  });
  broadcastToAdmins({ type: 'PAYMENT_PROOF_UPDATE', proofId: proof.id, status: 'SUBMITTED' });
  return proof;
}

// ─── Deciding ──────────────────────────────────────────────────────────────────

/**
 * Accept: the proof claim (SUBMITTED → ACCEPTED) and the payment it pays (the top-up's credit, or the penalty's PAID) happen in
 * ONE transaction, each a conditional claim, so a double click or two admins can never credit twice, and a top-up approved in
 * /top-ups meanwhile (or a penalty paid from the wallet) makes this a 409 with nothing changed.
 */
export async function accept(id: string, adminId: string) {
  try {
    const proof = await prisma.$transaction(async (tx) => {
      const claimed = await tx.paymentProof.updateMany({
        where: { id, status: 'SUBMITTED' },
        data: { status: 'ACCEPTED', reviewedById: adminId, reviewedAt: new Date() },
      });
      if (claimed.count === 0) {
        const existing = await tx.paymentProof.findUnique({ where: { id } });
        if (!existing) throw err(404, 'Payment proof not found');
        throw err(409, `This proof was already ${existing.status.toLowerCase()}`);
      }
      const row = await tx.paymentProof.findUniqueOrThrow({ where: { id } });
      if (row.kind === 'TOPUP') {
        await creditTopUpInTx(tx, row.topUpId!, `GCash ref ${row.gcashReference}`);
      } else {
        const paid = await tx.penalty.updateMany({
          where: { id: row.penaltyId!, status: 'OPEN' },
          data: { status: 'PAID', paidAt: new Date(), paidVia: 'GCASH' },
        });
        if (paid.count === 0) throw err(409, 'This penalty is no longer open');
      }
      return row;
    });
    await createAuditLog('ADMIN', adminId, id, 'PAYMENT_PROOF_ACCEPTED', {
      kind: proof.kind, topUpId: proof.topUpId, penaltyId: proof.penaltyId, amount: proof.amount.toNumber(),
    });
    broadcastToAdmins({ type: 'PAYMENT_PROOF_UPDATE', proofId: id, status: 'ACCEPTED' });
    if (proof.kind === 'PENALTY') broadcastToAdmins({ type: 'PENALTY_UPDATE', penaltyId: proof.penaltyId, status: 'PAID' });
    await notify({
      userId: proof.userId,
      kind: proof.kind === 'TOPUP' ? 'TOPUP_DECIDED' : 'PAYMENT_DECIDED',
      title: proof.kind === 'TOPUP' ? 'Top-up approved' : 'Penalty payment accepted',
      body:
        proof.kind === 'TOPUP'
          ? `₱${proof.amount.toNumber().toFixed(2)} was added to your wallet.`
          : `Your GCash payment of ₱${proof.amount.toNumber().toFixed(2)} for a penalty was accepted.`,
      href: proof.kind === 'TOPUP' ? '/wallet' : '/penalties',
    });
    return get(id);
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2034') throw err(409, 'This proof was already decided');
    throw e;
  }
}

/** Reject the proof, not the payment: the top-up stays pending (the penalty stays open) and the payer can submit again. */
export async function reject(id: string, adminId: string, reason: string) {
  const claimed = await prisma.paymentProof.updateMany({
    where: { id, status: 'SUBMITTED' },
    data: { status: 'REJECTED', rejectReason: reason, reviewedById: adminId, reviewedAt: new Date() },
  });
  if (claimed.count === 0) {
    const existing = await prisma.paymentProof.findUnique({ where: { id } });
    if (!existing) throw err(404, 'Payment proof not found');
    throw err(409, `This proof was already ${existing.status.toLowerCase()}`);
  }
  const proof = await prisma.paymentProof.findUniqueOrThrow({ where: { id } });
  await createAuditLog('ADMIN', adminId, id, 'PAYMENT_PROOF_REJECTED', { kind: proof.kind, reason });
  broadcastToAdmins({ type: 'PAYMENT_PROOF_UPDATE', proofId: id, status: 'REJECTED' });
  await notify({
    userId: proof.userId,
    kind: proof.kind === 'TOPUP' ? 'TOPUP_DECIDED' : 'PAYMENT_DECIDED',
    title: 'Payment proof not accepted',
    body: `${reason} You can send the proof again.`,
    href: proof.kind === 'TOPUP' ? '/wallet' : '/penalties',
  });
  return get(id);
}

// ─── Reading ───────────────────────────────────────────────────────────────────

const USER = { select: { id: true, fullName: true, email: true } } as const;

async function get(id: string) {
  return prisma.paymentProof.findUniqueOrThrow({ where: { id }, include: { user: USER } });
}

export async function adminList(f: { status?: string; kind?: string; page?: number; limit?: number }) {
  const where: Prisma.PaymentProofWhereInput = {
    ...(f.status && ['SUBMITTED', 'ACCEPTED', 'REJECTED'].includes(f.status) ? { status: f.status as 'SUBMITTED' } : {}),
    ...(f.kind && ['TOPUP', 'PENALTY'].includes(f.kind) ? { kind: f.kind as 'TOPUP' } : {}),
  };
  const limit = Math.min(Math.max(f.limit ?? 50, 1), 100);
  const page = Math.max(f.page ?? 1, 1);
  const [total, proofs, byStatus] = await Promise.all([
    prisma.paymentProof.count({ where }),
    prisma.paymentProof.findMany({
      where,
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
      include: { user: USER },
    }),
    prisma.paymentProof.groupBy({ by: ['status'], _count: true }),
  ]);
  const counts = { SUBMITTED: 0, ACCEPTED: 0, REJECTED: 0 };
  for (const g of byStatus) counts[g.status] = g._count;
  // What each proof pays, so the admin sees the top-up's reference code or the penalty's reason beside the screenshot.
  const topUps = await prisma.paymongoPayment.findMany({
    where: { id: { in: proofs.flatMap((p) => (p.topUpId ? [p.topUpId] : [])) } },
    select: { id: true, checkoutSessionId: true, status: true, amount: true },
  });
  const penalties = await prisma.penalty.findMany({
    where: { id: { in: proofs.flatMap((p) => (p.penaltyId ? [p.penaltyId] : [])) } },
    select: { id: true, kind: true, reason: true, status: true, amount: true },
  });
  const topUpOf = new Map(topUps.map((t) => [t.id, { ...t, reference: t.checkoutSessionId }]));
  const penaltyOf = new Map(penalties.map((p) => [p.id, p]));
  return {
    total,
    page,
    limit,
    counts,
    proofs: proofs.map((p) => ({
      ...p,
      topUp: p.topUpId ? topUpOf.get(p.topUpId) ?? null : null,
      penalty: p.penaltyId ? penaltyOf.get(p.penaltyId) ?? null : null,
    })),
  };
}

export async function mine(userId: string) {
  return prisma.paymentProof.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 50 });
}

/** The latest proof of each of these top-ups / penalties (for the additive `proof` field on their lists). */
export async function latestByTarget(ids: { topUpIds?: string[]; penaltyIds?: string[] }) {
  const rows = await prisma.paymentProof.findMany({
    where: {
      OR: [
        ...(ids.topUpIds?.length ? [{ topUpId: { in: ids.topUpIds } }] : []),
        ...(ids.penaltyIds?.length ? [{ penaltyId: { in: ids.penaltyIds } }] : []),
      ],
    },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true, topUpId: true, penaltyId: true, status: true, gcashReference: true, proofUrl: true, rejectReason: true,
      duplicateOfId: true, createdAt: true, reviewedAt: true,
    },
  });
  const latest = new Map<string, (typeof rows)[number]>();
  for (const r of rows) {
    const key = (r.topUpId ?? r.penaltyId)!;
    if (!latest.has(key)) latest.set(key, r);
  }
  return latest;
}
