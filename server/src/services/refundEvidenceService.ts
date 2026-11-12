import crypto from 'crypto';
import { prisma } from '../config/db';
import { createAuditLog } from '../utils/audit';
import { saveMedia } from '../utils/storage';

/**
 * The buyer's own evidence for a refund (Phase 5E E11.1, owner 2026-11-10: "Refunds dont actually show why, Admin dont see
 * Evidences Shown"). Up to MAX_EVIDENCE photos or videos per refund, added by the buyer while the refund is still open (REQUESTED or
 * PROCESSING), shown to the admin on the Return review and to the seller beside the reason. Record: docs/decisions/refund-reason-and-evidence.md.
 */

export const MAX_EVIDENCE = 3;
// Photos and videos (owner 2026-11-10: "Also Photos and Videos also"). Videos are what a phone records: mp4, webm, mov.
export const EVIDENCE_TYPES: Record<string, { ext: string; kind: 'PHOTO' | 'VIDEO' }> = {
  'image/jpeg': { ext: 'jpg', kind: 'PHOTO' },
  'image/png': { ext: 'png', kind: 'PHOTO' },
  'image/webp': { ext: 'webp', kind: 'PHOTO' },
  'video/mp4': { ext: 'mp4', kind: 'VIDEO' },
  'video/webm': { ext: 'webm', kind: 'VIDEO' },
  'video/quicktime': { ext: 'mov', kind: 'VIDEO' },
};
export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
const err = (status: number, message: string) => Object.assign(new Error(message), { status });

export const REASON_KINDS = ['NOT_AS_DESCRIBED', 'DAMAGED', 'WRONG_ITEM', 'MISSING_PARTS', 'CHANGED_MIND', 'OTHER'] as const;
export type RefundReasonKind = (typeof REASON_KINDS)[number];

type File = { buffer: Buffer; mimetype: string; originalname: string };

export async function addEvidence(refundId: string, buyerId: string, files: File[]) {
  if (!files.length) throw err(400, 'Attach at least one photo or video');
  const refund = await prisma.refund.findUnique({ where: { id: refundId }, select: { id: true, buyerId: true, status: true, orderId: true } });
  if (!refund) throw err(404, 'Refund not found');
  if (refund.buyerId !== buyerId) throw err(403, 'Only the buyer who asked can add photos or videos');
  if (refund.status !== 'REQUESTED' && refund.status !== 'PROCESSING') throw err(409, 'This refund is already decided');
  // Only the buyer's own count: the seller's evidence (E11.23) has its own cap.
  const have = await prisma.refundEvidence.count({ where: { refundId, uploadedById: buyerId } });
  if (have + files.length > MAX_EVIDENCE) throw err(409, `Up to ${MAX_EVIDENCE} photos or videos per refund (${have} already added)`);

  for (const f of files) {
    const t = EVIDENCE_TYPES[f.mimetype];
    if (!t) throw err(400, 'Only photos (jpg, png, webp) and videos (mp4, webm, mov) can be added');
    if (f.buffer.length > (t.kind === 'VIDEO' ? MAX_VIDEO_BYTES : MAX_PHOTO_BYTES)) {
      throw err(400, t.kind === 'VIDEO' ? 'A video can be up to 50 MB' : 'A photo can be up to 8 MB');
    }
  }
  const rows = [];
  for (const f of files) {
    const t = EVIDENCE_TYPES[f.mimetype]!;
    const url = await saveMedia(`refund-evidence/${crypto.randomBytes(12).toString('hex')}.${t.ext}`, f.buffer, f.mimetype);
    rows.push(
      await prisma.refundEvidence.create({ data: { refundId, kind: t.kind, url, mimeType: f.mimetype, bytes: f.buffer.length, uploadedById: buyerId } }),
    );
  }
  await createAuditLog('ORDER', buyerId, refund.orderId, 'REFUND_EVIDENCE_ADDED', { refundId, count: rows.length });
  return rows.map(shape);
}

export function shape(e: { id: string; kind: string; url: string; mimeType: string | null; createdAt: Date }) {
  return { id: e.id, kind: e.kind, url: e.url, mimeType: e.mimeType, createdAt: e.createdAt };
}

export function listEvidence(refundId: string) {
  return prisma.refundEvidence.findMany({ where: { refundId }, orderBy: { createdAt: 'asc' }, select: { id: true, kind: true, url: true, mimeType: true, createdAt: true, uploadedById: true } });
}
