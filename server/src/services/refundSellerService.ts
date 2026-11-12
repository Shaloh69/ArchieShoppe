import crypto from 'crypto';
import { prisma } from '../config/db';
import { createAuditLog } from '../utils/audit';
import { saveMedia } from '../utils/storage';
import { broadcastToAdmins } from '../ws/broadcaster';
import { notify } from './notificationService';
import { EVIDENCE_TYPES, MAX_EVIDENCE, MAX_PHOTO_BYTES, MAX_VIDEO_BYTES } from './refundEvidenceService';

/**
 * The seller answers a refund request (Phase 5E E11.23, docs/decisions/disputes-and-seller-answers.md). Shopee gives the seller two
 * days to accept or contest; here the admin stays the final decision (money moves only by admin action, CLAUDE.md section 2), so the
 * answer is what the admin reads beside the buyer's reason and photos. Once, within SELLER_RESPONSE_HOURS of the request; silence
 * changes nothing (the admin decides as before). The seller may add up to 3 photos or videos of their own (RefundEvidence rows
 * uploaded by the seller).
 */

const err = (status: number, message: string) => Object.assign(new Error(message), { status });
export const SELLER_RESPONSE_HOURS = 48;
const OPEN = ['REQUESTED', 'PROCESSING'] as const;

export async function respond(refundId: string, sellerId: string, rawResponse: unknown, rawNote: unknown) {
  if (rawResponse !== 'ACCEPT' && rawResponse !== 'CONTEST') throw err(400, 'Answer ACCEPT or CONTEST');
  const note = typeof rawNote === 'string' ? rawNote.trim() : '';
  if (rawResponse === 'CONTEST' && (note.length < 10 || note.length > 500)) throw err(400, 'Tell the admin why in 10 to 500 characters');
  if (note.length > 500) throw err(400, 'The note can be up to 500 characters');

  const refund = await prisma.refund.findUnique({ where: { id: refundId }, include: { order: { select: { id: true, item: { select: { title: true } } } } } });
  if (!refund) throw err(404, 'Refund not found');
  if (refund.sellerId !== sellerId) throw err(403, 'Only the seller of this order can answer');
  if (!(OPEN as readonly string[]).includes(refund.status)) throw err(409, 'This refund is already decided');
  if (Date.now() - refund.requestedAt.getTime() > SELLER_RESPONSE_HOURS * 3_600_000) {
    throw err(409, `The ${SELLER_RESPONSE_HOURS} hours to answer have passed: the admin decides`);
  }
  // Once: a double tap, or the other tab, cannot answer twice or flip the answer.
  const claimed = await prisma.refund.updateMany({
    where: { id: refundId, sellerResponse: null, status: { in: [...OPEN] } },
    data: { sellerResponse: rawResponse, sellerNote: note || null, sellerRespondedAt: new Date() },
  });
  if (claimed.count === 0) throw err(409, 'You already answered this request');
  await createAuditLog('ORDER', sellerId, refund.orderId, 'REFUND_SELLER_RESPONSE', { refundId, response: rawResponse, note: note || null });
  broadcastToAdmins({ type: 'REFUND_UPDATE', refundId, status: refund.status });
  await notify({
    userId: refund.buyerId,
    kind: 'REFUND_ANSWERED',
    title: rawResponse === 'ACCEPT' ? 'The seller agreed to your refund request' : 'The seller contested your refund request',
    body:
      rawResponse === 'ACCEPT'
        ? `The seller of "${refund.order.item.title}" agrees. An admin makes the final decision.`
        : `The seller of "${refund.order.item.title}" does not agree and told the admin why. An admin makes the final decision with both sides.`,
    href: `/refunds/${refundId}`,
  });
  return prisma.refund.findUniqueOrThrow({ where: { id: refundId } });
}

type File = { buffer: Buffer; mimetype: string; originalname: string };

/** The seller's own photos or videos for the admin (up to MAX_EVIDENCE of theirs; the buyer's count separately). */
export async function addEvidence(refundId: string, sellerId: string, files: File[]) {
  if (!files.length) throw err(400, 'Attach at least one photo or video');
  const refund = await prisma.refund.findUnique({ where: { id: refundId }, select: { id: true, sellerId: true, status: true, orderId: true } });
  if (!refund) throw err(404, 'Refund not found');
  if (refund.sellerId !== sellerId) throw err(403, 'Only the seller of this order can add photos or videos');
  if (!(OPEN as readonly string[]).includes(refund.status)) throw err(409, 'This refund is already decided');
  const have = await prisma.refundEvidence.count({ where: { refundId, uploadedById: sellerId } });
  if (have + files.length > MAX_EVIDENCE) throw err(409, `Up to ${MAX_EVIDENCE} photos or videos from you (${have} already added)`);
  for (const f of files) {
    const t = EVIDENCE_TYPES[f.mimetype];
    if (!t) throw err(400, 'Only photos (jpg, png, webp) and videos (mp4, webm, mov) can be added');
    if (f.buffer.length > (t.kind === 'VIDEO' ? MAX_VIDEO_BYTES : MAX_PHOTO_BYTES)) throw err(400, t.kind === 'VIDEO' ? 'A video can be up to 50 MB' : 'A photo can be up to 8 MB');
  }
  const rows = [];
  for (const f of files) {
    const t = EVIDENCE_TYPES[f.mimetype]!;
    const url = await saveMedia(`refund-evidence/${crypto.randomBytes(12).toString('hex')}.${t.ext}`, f.buffer, f.mimetype);
    rows.push(await prisma.refundEvidence.create({ data: { refundId, kind: t.kind, url, mimeType: f.mimetype, bytes: f.buffer.length, uploadedById: sellerId } }));
  }
  await createAuditLog('ORDER', sellerId, refund.orderId, 'REFUND_SELLER_EVIDENCE_ADDED', { refundId, count: rows.length });
  return rows.map((e) => ({ id: e.id, kind: e.kind, url: e.url, mimeType: e.mimeType, createdAt: e.createdAt, uploadedById: e.uploadedById }));
}
