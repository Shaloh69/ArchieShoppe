import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import multer from 'multer';
import { VerificationStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/db';
import { env } from '../config/env';
import { createAuditLog } from '../utils/audit';
import { notify } from './notificationService';

/**
 * Account verification with a student-ID photo (Phase 5E E11.5, owner 2026-11-10; EngiRent's ID photo + staff queue).
 * docs/decisions/account-verification.md.
 *
 * A student sends a photo of their student ID; an admin looks at it and approves (users.isVerified = true) or refuses with a reason
 * the student reads. One PENDING request per student at a time. No money moves.
 *
 * The photo is personal data (name, ID number, face). Unlike every other upload it is NOT under MEDIA_DIR (which express.static
 * serves to anyone holding the URL): it lives under PRIVATE_MEDIA_DIR, the database keeps a path relative to it (never a URL), and
 * it is read only through GET /api/verification/:id/photo, for its owner or an admin. Deleting the account deletes the rows and
 * the files (accountStatusService.deleteAccount calls purgeForUser).
 */

const err = (status: number, message: string) => Object.assign(new Error(message), { status });

export const PRIVATE_ROOT = path.resolve(env.PRIVATE_MEDIA_DIR ?? path.join(path.dirname(path.resolve(env.MEDIA_DIR)), 'private-media'));

const MAX_BYTES = 8 * 1024 * 1024;

/** In memory, one file, 8 MB: the content is checked (sniffed) before anything is written. */
export const verificationUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_BYTES, files: 1 } });

/** The type from the file's own bytes, not its name or the browser's claim: only JPEG, PNG and WebP. */
export function sniffImage(buf: Buffer): { mime: string; ext: string } | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpg' };
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: 'image/png', ext: 'png' };
  if (buf.length >= 12 && buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') return { mime: 'image/webp', ext: 'webp' };
  return null;
}

/** A stored path resolved under PRIVATE_ROOT; anything that would escape it is refused. */
function privateFile(rel: string): string {
  const target = path.resolve(PRIVATE_ROOT, rel);
  if (!target.startsWith(PRIVATE_ROOT + path.sep)) throw err(500, 'Refusing a path outside the private folder');
  return target;
}

type Row = { id: string; status: VerificationStatus; reason: string | null; createdAt: Date; decidedAt: Date | null };
/** What a client sees: never photoPath, the photo only through the guarded endpoint. */
const view = (r: Row) => ({
  id: r.id,
  status: r.status,
  reason: r.reason,
  createdAt: r.createdAt,
  decidedAt: r.decidedAt,
  photoUrl: `/api/verification/${r.id}/photo`,
});

// ─── Student ────────────────────────────────────────────────────────────────────

export async function submit(userId: string, file: { buffer: Buffer } | undefined) {
  if (!file) throw err(400, 'Attach a photo of your student ID');
  const kind = sniffImage(file.buffer);
  if (!kind) throw err(400, 'The photo must be a JPG, PNG or WebP image');
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { isVerified: true } });
  if (!user) throw err(404, 'User not found');
  if (user.isVerified) throw err(409, 'Your account is already verified');
  if (await prisma.verificationRequest.count({ where: { userId, status: 'PENDING' } })) {
    throw err(409, 'Your photo is already waiting for an admin');
  }

  const rel = `verification/${crypto.randomBytes(16).toString('hex')}.${kind.ext}`;
  const target = privateFile(rel);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, file.buffer, { flag: 'wx' });
  try {
    // Re-checked inside a transaction (two quick submits): the second sees the first's PENDING row.
    const row = await prisma.$transaction(async (tx) => {
      if (await tx.verificationRequest.count({ where: { userId, status: 'PENDING' } })) throw err(409, 'Your photo is already waiting for an admin');
      return tx.verificationRequest.create({ data: { userId, photoPath: rel, mimeType: kind.mime } });
    });
    await createAuditLog('AUTH', userId, `verification:${row.id}`, 'VERIFICATION_REQUESTED', null);
    return view(row);
  } catch (e) {
    await fs.rm(target, { force: true });
    throw e;
  }
}

export async function mine(userId: string) {
  const [user, latest] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { isVerified: true } }),
    prisma.verificationRequest.findFirst({ where: { userId }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] }),
  ]);
  if (!user) throw err(404, 'User not found');
  return { isVerified: user.isVerified, request: latest ? view(latest) : null };
}

/** The photo, for its owner or an admin. 404 for an unknown id (an admin) or someone else's (403 only when it exists). */
export async function photo(requestId: string, viewer: { userId: string; role: string }) {
  const row = await prisma.verificationRequest.findUnique({ where: { id: requestId } });
  if (!row) throw err(404, 'Not found');
  if (viewer.role !== 'ADMIN' && row.userId !== viewer.userId) throw err(403, 'Not yours');
  try {
    return { data: await fs.readFile(privateFile(row.photoPath)), mimeType: row.mimeType };
  } catch {
    throw err(404, 'The photo is no longer stored');
  }
}

// ─── Admin ──────────────────────────────────────────────────────────────────────

export const queueSchema = z.object({
  status: z.nativeEnum(VerificationStatus).default('PENDING'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

export async function queue(q: z.infer<typeof queueSchema>) {
  const where = { status: q.status, user: { deletedAt: null } };
  const [rows, total] = await Promise.all([
    prisma.verificationRequest.findMany({
      where,
      // The queue is first come, first served; decided lists read newest first.
      orderBy: q.status === 'PENDING' ? [{ createdAt: 'asc' }, { id: 'asc' }] : [{ decidedAt: 'desc' }, { id: 'desc' }],
      skip: (q.page - 1) * q.limit,
      take: q.limit,
      include: {
        user: {
          select: {
            id: true, email: true, fullName: true, role: true, isVerified: true, createdAt: true, deactivatedAt: true,
            _count: { select: { items: true, buyerOrders: true, sellerOrders: true } },
          },
        },
        decidedBy: { select: { fullName: true } },
      },
    }),
    prisma.verificationRequest.count({ where }),
  ]);
  return {
    total,
    page: q.page,
    requests: rows.map((r) => ({
      ...view(r),
      decidedBy: r.decidedBy?.fullName ?? null,
      user: {
        id: r.user.id,
        email: r.user.email,
        fullName: r.user.fullName,
        role: r.user.role,
        isVerified: r.user.isVerified,
        createdAt: r.user.createdAt,
        deactivated: !!r.user.deactivatedAt,
        listings: r.user._count.items,
        orders: r.user._count.buyerOrders + r.user._count.sellerOrders,
      },
    })),
  };
}

export const decideSchema = z.discriminatedUnion('approved', [
  z.object({ approved: z.literal(true) }),
  z.object({
    approved: z.literal(false),
    reason: z.string().trim().min(10, 'Tell the student what to fix (at least 10 characters)').max(500),
  }),
]);

export async function decide(requestId: string, adminId: string, input: z.infer<typeof decideSchema>) {
  const now = new Date();
  const row = await prisma.$transaction(async (tx) => {
    const r = await tx.verificationRequest.findUnique({ where: { id: requestId } });
    if (!r) throw err(404, 'Request not found');
    // Exactly once: the update only matches while it is still PENDING (a second admin clicking at the same time gets 409).
    const done = await tx.verificationRequest.updateMany({
      where: { id: requestId, status: 'PENDING' },
      data: input.approved
        ? { status: 'APPROVED', reason: null, decidedAt: now, decidedById: adminId }
        : { status: 'REFUSED', reason: input.reason, decidedAt: now, decidedById: adminId },
    });
    if (done.count === 0) throw err(409, 'This request was already decided');
    if (input.approved) await tx.user.update({ where: { id: r.userId }, data: { isVerified: true } });
    return tx.verificationRequest.findUniqueOrThrow({ where: { id: requestId } });
  });

  await createAuditLog('ADMIN', adminId, `verification:${row.id}`, input.approved ? 'VERIFICATION_APPROVED' : 'VERIFICATION_REFUSED', {
    userId: row.userId,
    ...(input.approved ? {} : { reason: input.reason }),
  });
  await notify({
    userId: row.userId,
    kind: 'VERIFICATION_DECIDED',
    title: input.approved ? 'Your account is verified' : 'We could not verify your account',
    body: input.approved
      ? 'An admin checked your student ID. Your account is now a verified student account.'
      : `${input.reason} You can send a new photo from your profile.`,
    href: '/profile',
  });
  return view(row);
}

// ─── Account deletion ───────────────────────────────────────────────────────────

/**
 * Every request and photo file of a user, for the account deletion (both modes). The files go first, while their paths are still
 * known; a file that cannot be deleted is logged (its row still goes: the deletion is not held up by a disk error).
 */
export async function purgeForUser(userId: string) {
  const rows = await prisma.verificationRequest.findMany({ where: { userId }, select: { photoPath: true } });
  for (const r of rows) {
    try {
      await fs.rm(privateFile(r.photoPath), { force: true });
    } catch (e) {
      console.error(`[verification] could not delete a photo of ${userId}`, e);
    }
  }
  await prisma.verificationRequest.deleteMany({ where: { userId } });
}
