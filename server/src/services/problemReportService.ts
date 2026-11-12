import crypto from 'crypto';
import { Prisma, PenaltyKind, ProblemReportReason, ProblemReportTarget } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/db';
import { createAuditLog } from '../utils/audit';
import { saveMedia } from '../utils/storage';
import { broadcastToAdmins } from '../ws/broadcaster';
import { creditWalletInTx } from './walletService';
import { notify } from './notificationService';
import * as penalties from './penaltyService';
import * as accountStatus from './accountStatusService';
import { rejectListing } from './listingReviewService';
import { EVIDENCE_TYPES, MAX_PHOTO_BYTES, MAX_VIDEO_BYTES } from './refundEvidenceService';

/**
 * "Report a problem" (Phase 5E E11.16 order, both sides; E11.18 listing or user), one admin queue. Record:
 * docs/decisions/problem-reports.md. A report is the person's account of what happened; the admin decides with the evidence
 * beside it (the locker's openings and recordings around the order) and may take several actions at once: a penalty, a full
 * refund of money still held, take the listing down, deactivate a user, or dismiss. Everyone is told the outcome through
 * notify(); the reporter is told "actioned" or "dismissed" and the note, NEVER what was done to the other person.
 */

const err = (status: number, message: string) => Object.assign(new Error(message), { status });

export const MAX_MEDIA = 3;

export const REASONS_BY_TARGET: Record<ProblemReportTarget, ProblemReportReason[]> = {
  ORDER: ['TOOK_MORE_THAN_PAID', 'WRONG_OR_DAMAGED_ITEM', 'LOCKER_LEFT_OPEN', 'DID_NOT_SHOW', 'OTHER'],
  LISTING: ['PROHIBITED_LISTING', 'FAKE_LISTING', 'NEVER_DROPPED_OFF', 'OTHER'],
  USER: ['ABUSE', 'FAKE_LISTING', 'OTHER'],
};

export const createSchema = z.object({
  target: z.enum(['ORDER', 'LISTING', 'USER']),
  orderId: z.string().min(1).optional(),
  itemId: z.string().min(1).optional(),
  userId: z.string().min(1).optional(),
  reason: z.enum(['TOOK_MORE_THAN_PAID', 'WRONG_OR_DAMAGED_ITEM', 'LOCKER_LEFT_OPEN', 'DID_NOT_SHOW', 'PROHIBITED_LISTING', 'FAKE_LISTING', 'NEVER_DROPPED_OFF', 'ABUSE', 'OTHER']),
  text: z.string().trim().min(10, 'Say what happened (at least 10 characters)').max(1000),
});

const actionSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('PENALTY'),
    userId: z.string().min(1),
    kind: z.enum(Object.values(PenaltyKind) as [PenaltyKind, ...PenaltyKind[]]),
    amount: z.number().positive().max(1000).optional(),
    reason: z.string().trim().min(5).max(500),
  }),
  z.object({ type: z.literal('REFUND_BUYER') }),
  z.object({ type: z.literal('HIDE_LISTING') }),
  z.object({ type: z.literal('DEACTIVATE_USER'), userId: z.string().min(1) }),
]);

export const decideSchema = z.object({
  outcome: z.enum(['DISMISS', 'ACTION']),
  note: z.string().trim().min(3, 'Say how it was decided').max(500),
  actions: z.array(actionSchema).max(4).optional(),
});

type Action = z.infer<typeof actionSchema>;

export async function create(reporterId: string, raw: z.infer<typeof createSchema>) {
  const data = createSchema.parse(raw);
  if (!REASONS_BY_TARGET[data.target].includes(data.reason)) throw err(400, 'That reason does not fit this kind of report');

  let side: string | null = null;
  let openKey: string;
  let orderId: string | null = null;
  let itemId: string | null = null;
  let targetUserId: string | null = null;

  if (data.target === 'ORDER') {
    if (!data.orderId) throw err(400, 'Say which order');
    const order = await prisma.order.findUnique({ where: { id: data.orderId }, select: { id: true, buyerId: true, sellerId: true, itemId: true } });
    if (!order) throw err(404, 'Order not found');
    if (order.buyerId !== reporterId && order.sellerId !== reporterId) throw err(403, 'You are not part of this order');
    side = order.buyerId === reporterId ? 'BUYER' : 'SELLER';
    orderId = order.id;
    itemId = order.itemId;
    targetUserId = side === 'BUYER' ? order.sellerId : order.buyerId;
    openKey = `ORDER:${order.id}:${side}`;
  } else if (data.target === 'LISTING') {
    if (!data.itemId) throw err(400, 'Say which listing');
    const item = await prisma.item.findUnique({ where: { id: data.itemId }, select: { id: true, sellerId: true } });
    if (!item) throw err(404, 'Listing not found');
    if (item.sellerId === reporterId) throw err(400, 'You cannot report your own listing');
    itemId = item.id;
    targetUserId = item.sellerId;
    openKey = `LISTING:${item.id}:${reporterId}`;
  } else {
    if (!data.userId) throw err(400, 'Say which person');
    if (data.userId === reporterId) throw err(400, 'You cannot report yourself');
    const user = await prisma.user.findUnique({ where: { id: data.userId }, select: { id: true, role: true, deletedAt: true } });
    if (!user || user.deletedAt) throw err(404, 'Person not found');
    if (user.role === 'ADMIN') throw err(400, 'That account cannot be reported');
    targetUserId = user.id;
    openKey = `USER:${user.id}:${reporterId}`;
  }

  let report;
  try {
    report = await prisma.problemReport.create({
      data: { target: data.target, reporterId, side, orderId, itemId, targetUserId, reason: data.reason, text: data.text, openKey },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw err(409, 'You already have an open report on this: wait for the answer, or add to it');
    throw e;
  }
  await createAuditLog('ORDER', reporterId, orderId ?? itemId ?? targetUserId ?? report.id, 'PROBLEM_REPORTED', { reportId: report.id, target: data.target, reason: data.reason, side });
  broadcastToAdmins({ type: 'PROBLEM_REPORT_UPDATE', reportId: report.id, status: 'OPEN' });
  return shapeOwn(report, []);
}

type MediaFile = { buffer: Buffer; mimetype: string; originalname: string };

export async function addMedia(reportId: string, userId: string, files: MediaFile[]) {
  if (!files.length) throw err(400, 'Attach at least one photo or video');
  const report = await prisma.problemReport.findUnique({ where: { id: reportId }, select: { id: true, reporterId: true, status: true } });
  if (!report) throw err(404, 'Report not found');
  if (report.reporterId !== userId) throw err(403, 'Only the person who reported can add photos or videos');
  if (report.status !== 'OPEN') throw err(409, 'This report is already decided');
  const have = await prisma.problemReportMedia.count({ where: { reportId } });
  if (have + files.length > MAX_MEDIA) throw err(409, `Up to ${MAX_MEDIA} photos or videos per report (${have} already added)`);
  for (const f of files) {
    const t = EVIDENCE_TYPES[f.mimetype];
    if (!t) throw err(400, 'Only photos (jpg, png, webp) and videos (mp4, webm, mov) can be added');
    if (f.buffer.length > (t.kind === 'VIDEO' ? MAX_VIDEO_BYTES : MAX_PHOTO_BYTES)) throw err(400, t.kind === 'VIDEO' ? 'A video can be up to 50 MB' : 'A photo can be up to 8 MB');
  }
  const rows = [];
  for (const f of files) {
    const t = EVIDENCE_TYPES[f.mimetype]!;
    const url = await saveMedia(`problem-reports/${crypto.randomBytes(12).toString('hex')}.${t.ext}`, f.buffer, f.mimetype);
    rows.push(await prisma.problemReportMedia.create({ data: { reportId, kind: t.kind, url, mimeType: f.mimetype, bytes: f.buffer.length } }));
  }
  return rows.map(shapeMedia);
}

const shapeMedia = (m: { id: string; kind: string; url: string; mimeType: string | null; createdAt: Date }) => ({ id: m.id, kind: m.kind, url: m.url, mimeType: m.mimeType, createdAt: m.createdAt });

type ReportRow = Awaited<ReturnType<typeof prisma.problemReport.findFirstOrThrow>>;

/** What the reporter sees of their own report: the outcome in words and the admin's note, never the actions taken on the other person. */
function shapeOwn(r: ReportRow, media: Parameters<typeof shapeMedia>[0][]) {
  return {
    id: r.id,
    target: r.target,
    side: r.side,
    orderId: r.orderId,
    itemId: r.itemId,
    reason: r.reason,
    text: r.text,
    status: r.status,
    decision: r.decision,
    decidedAt: r.decidedAt,
    createdAt: r.createdAt,
    media: media.map(shapeMedia),
  };
}

export async function mine(userId: string, f: { orderId?: string } = {}) {
  const rows = await prisma.problemReport.findMany({
    where: { reporterId: userId, ...(f.orderId ? { orderId: f.orderId } : {}) },
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: { media: { orderBy: { createdAt: 'asc' } } },
  });
  return { reports: rows.map((r) => shapeOwn(r, r.media)) };
}

export async function adminList(f: { status?: string; target?: string; page?: number; limit?: number }) {
  const where: Prisma.ProblemReportWhereInput = {
    ...(f.status === 'open' ? { status: 'OPEN' } : f.status === 'done' ? { status: { in: ['ACTIONED', 'DISMISSED'] } } : {}),
    ...(f.target && ['ORDER', 'LISTING', 'USER'].includes(f.target) ? { target: f.target as ProblemReportTarget } : {}),
  };
  const limit = Math.min(Math.max(f.limit ?? 30, 1), 100);
  const page = Math.max(f.page ?? 1, 1);
  const [total, open, rows] = await Promise.all([
    prisma.problemReport.count({ where }),
    prisma.problemReport.count({ where: { status: 'OPEN' } }),
    prisma.problemReport.findMany({
      where,
      orderBy: f.status === 'done' ? { decidedAt: 'desc' } : { createdAt: 'asc' },
      skip: (page - 1) * limit,
      take: limit,
      include: { reporter: { select: { id: true, fullName: true, email: true } }, media: { select: { id: true } } },
    }),
  ]);
  return {
    total,
    open,
    page,
    limit,
    reports: rows.map((r) => ({
      id: r.id, target: r.target, side: r.side, reason: r.reason, text: r.text, status: r.status, orderId: r.orderId, itemId: r.itemId,
      targetUserId: r.targetUserId, reporter: r.reporter, mediaCount: r.media.length, decision: r.decision, decidedAt: r.decidedAt, createdAt: r.createdAt,
    })),
  };
}

/** Everything the admin needs on one screen. Never the pickup or seller code. */
export async function adminDetail(id: string) {
  const r = await prisma.problemReport.findUnique({
    where: { id },
    include: { reporter: { select: { id: true, fullName: true, email: true } }, media: { orderBy: { createdAt: 'asc' } } },
  });
  if (!r) throw err(404, 'Report not found');

  const order = r.orderId
    ? await prisma.order.findUnique({
        where: { id: r.orderId },
        select: {
          id: true, status: true, amount: true, quantity: true, slotId: true, createdAt: true, pickedUpAt: true, holdEndsAt: true,
          buyer: { select: { id: true, fullName: true, email: true } },
          seller: { select: { id: true, fullName: true, email: true } },
          item: { select: { id: true, title: true, status: true, imageUrl: true } },
          events: { orderBy: { createdAt: 'asc' }, select: { id: true, event: true, actor: true, createdAt: true } },
        },
      })
    : null;
  const item = r.itemId
    ? await prisma.item.findUnique({ where: { id: r.itemId }, select: { id: true, title: true, status: true, imageUrl: true, price: true, slotId: true, sellerId: true, seller: { select: { id: true, fullName: true, email: true } } } })
    : null;
  const target = r.targetUserId
    ? await prisma.user.findUnique({ where: { id: r.targetUserId }, select: { id: true, fullName: true, email: true, deactivatedAt: true, restrictedUntilReviewAt: true } })
    : null;
  const openings = r.orderId || r.itemId
    ? await prisma.lockerOpening.findMany({
        where: { OR: [...(r.orderId ? [{ orderId: r.orderId }] : []), ...(r.itemId ? [{ itemId: r.itemId }] : [])] },
        orderBy: { unlockedAt: 'asc' },
        take: 50,
        select: { id: true, slotId: true, role: true, userId: true, delivered: true, unlockedAt: true, recordingStatus: true, recordingUrl: true, closedConfirmed: true, reviewedAt: true },
      })
    : [];
  const [otherReports, penaltiesOnTarget] = await Promise.all([
    prisma.problemReport.count({ where: { id: { not: r.id }, OR: [...(r.orderId ? [{ orderId: r.orderId }] : []), ...(r.targetUserId ? [{ targetUserId: r.targetUserId }] : [])] } }),
    r.targetUserId ? prisma.penalty.count({ where: { userId: r.targetUserId, status: { not: 'WAIVED' } } }) : Promise.resolve(0),
  ]);
  return {
    report: {
      id: r.id, target: r.target, side: r.side, reason: r.reason, text: r.text, status: r.status, decision: r.decision, actions: r.actions,
      decidedAt: r.decidedAt, decidedById: r.decidedById, createdAt: r.createdAt, reporter: r.reporter, media: r.media.map(shapeMedia),
    },
    order,
    item,
    target,
    openings,
    otherReports,
    penaltiesOnTarget,
  };
}

/** The ids a PENALTY may name: the people this report is about (the order's two sides, the listing's seller, the reported user). */
async function partyIds(r: ReportRow): Promise<Set<string>> {
  const ids = new Set<string>();
  if (r.orderId) {
    const o = await prisma.order.findUnique({ where: { id: r.orderId }, select: { buyerId: true, sellerId: true } });
    if (o) { ids.add(o.buyerId); ids.add(o.sellerId); }
  }
  if (r.targetUserId) ids.add(r.targetUserId);
  ids.add(r.reporterId);
  return ids;
}

export async function decide(id: string, adminId: string, raw: unknown) {
  const body = decideSchema.parse(raw);
  const r = await prisma.problemReport.findUnique({ where: { id } });
  if (!r) throw err(404, 'Report not found');
  if (r.status !== 'OPEN') throw err(409, 'This report was already decided');
  const actions: Action[] = body.outcome === 'ACTION' ? body.actions ?? [] : [];
  if (body.outcome === 'ACTION' && actions.length === 0) throw err(400, 'Choose at least one action, or dismiss the report');
  if (body.outcome === 'DISMISS' && (body.actions?.length ?? 0) > 0) throw err(400, 'A dismissed report takes no actions');

  // Validate everything that can be validated BEFORE the report is claimed, so a refused action leaves the report open.
  const parties = await partyIds(r);
  for (const a of actions) {
    if (a.type === 'PENALTY' && !parties.has(a.userId)) throw err(400, 'A penalty can only go to someone this report is about');
    if (a.type === 'PENALTY' && a.kind === 'ADMIN_ISSUED' && !a.amount) throw err(400, 'An admin-issued penalty needs an amount');
    if (a.type === 'REFUND_BUYER') {
      const o = r.orderId ? await prisma.order.findUnique({ where: { id: r.orderId }, select: { status: true } }) : null;
      if (!o) throw err(400, 'There is no order to refund on this report');
      if (o.status !== 'HELD') throw err(409, 'Only money still held can be refunded here (the order is already settled): use a penalty or the refund queue');
    }
    if (a.type === 'HIDE_LISTING') {
      const it = r.itemId ? await prisma.item.findUnique({ where: { id: r.itemId }, select: { status: true } }) : null;
      if (!it) throw err(400, 'There is no listing on this report');
      if (it.status !== 'DRAFT' && it.status !== 'ACTIVE') throw err(409, `The listing is ${it.status.toLowerCase()}: it cannot be taken down now`);
    }
    if (a.type === 'DEACTIVATE_USER') {
      if (!parties.has(a.userId) || a.userId === r.reporterId) throw err(400, 'Only the person reported can be deactivated here');
      const u = await prisma.user.findUnique({ where: { id: a.userId }, select: { role: true, deactivatedAt: true } });
      if (!u) throw err(404, 'User not found');
      if (u.role === 'ADMIN') throw err(400, 'An admin account cannot be deactivated from a report');
      if (u.deactivatedAt) throw err(409, 'That account is already deactivated');
    }
  }

  // One admin wins: the conditional claim frees the one-open-report slot too.
  const claimed = await prisma.problemReport.updateMany({
    where: { id, status: 'OPEN' },
    data: { status: body.outcome === 'DISMISS' ? 'DISMISSED' : 'ACTIONED', openKey: null, decision: body.note, decidedById: adminId, decidedAt: new Date() },
  });
  if (claimed.count === 0) throw err(409, 'This report was already decided');

  const results: Record<string, unknown>[] = [];
  for (const a of actions) {
    try {
      if (a.type === 'PENALTY') {
        const p = await penalties.issue(adminId, { userId: a.userId, kind: a.kind, amount: a.amount, reason: a.reason, orderId: r.orderId ?? undefined, itemId: r.itemId ?? undefined });
        results.push({ type: a.type, ok: true, penaltyId: p.id, userId: a.userId, amount: Number(p.amount) });
      } else if (a.type === 'REFUND_BUYER') {
        results.push({ type: a.type, ok: true, ...(await refundHeldOrder(r.orderId!, adminId, r.id)) });
      } else if (a.type === 'HIDE_LISTING') {
        await rejectListing(r.itemId!, adminId, `Taken down after a report: ${body.note}`.slice(0, 500));
        results.push({ type: a.type, ok: true, itemId: r.itemId });
      } else {
        await accountStatus.deactivate(a.userId, adminId, `Deactivated after a report: ${body.note}`);
        results.push({ type: a.type, ok: true, userId: a.userId });
      }
    } catch (e) {
      results.push({ type: a.type, ok: false, error: (e as Error).message });
    }
  }
  await prisma.problemReport.update({ where: { id }, data: { actions: results as Prisma.InputJsonValue } });
  await createAuditLog('ORDER', adminId, r.orderId ?? r.itemId ?? r.targetUserId ?? id, 'PROBLEM_REPORT_DECIDED', { reportId: id, outcome: body.outcome, note: body.note, results });
  broadcastToAdmins({ type: 'PROBLEM_REPORT_UPDATE', reportId: id, status: body.outcome === 'DISMISS' ? 'DISMISSED' : 'ACTIONED' });

  await notify({
    userId: r.reporterId,
    kind: 'PROBLEM_REPORT_DECIDED',
    title: body.outcome === 'DISMISS' ? 'Your report was reviewed' : 'Your report was acted on',
    body: `${body.outcome === 'DISMISS' ? 'We looked into it and took no action.' : 'We looked into it and took action.'} ${body.note}`.slice(0, 1000),
    href: r.orderId ? `/history/${r.orderId}` : '/notifications',
  });
  return { report: (await adminDetail(id)).report, results };
}

/** Full refund of money still held for the order, from the held amount: the seller is never paid for it. One transaction. */
async function refundHeldOrder(orderId: string, adminId: string, reportId: string) {
  const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId }, include: { item: { select: { title: true } } } });
  const amount = order.amount.toNumber();
  await prisma.$transaction(async (tx) => {
    const claimed = await tx.order.updateMany({ where: { id: orderId, status: 'HELD' }, data: { status: 'REFUNDED' } });
    if (claimed.count === 0) throw err(409, 'The order changed while you were deciding');
    await creditWalletInTx(tx, order.buyerId, amount, 'REFUND', orderId, `Refunded after a report: ${order.item.title}`);
    await tx.orderEvent.create({ data: { orderId, event: 'REFUNDED_AFTER_REPORT', actor: adminId, metadata: { refunded: amount, reportId } } });
  });
  await createAuditLog('ORDER', adminId, orderId, 'ORDER_REFUNDED_AFTER_REPORT', { refunded: amount, reportId });
  broadcastToAdmins({ type: 'ORDER_UPDATE', orderId, status: 'REFUNDED' });
  await notify({ userId: order.buyerId, kind: 'REFUND_DECIDED', title: 'You were refunded in full', body: `₱${amount.toFixed(2)} for "${order.item.title}" is back in your wallet.`, href: `/history/${orderId}` });
  await notify({ userId: order.sellerId, kind: 'REFUND_DECIDED', title: 'An order was refunded', body: `"${order.item.title}" was refunded to the buyer after a report; you are not paid for it.`, href: '/sales' });
  return { orderId, refunded: amount };
}
