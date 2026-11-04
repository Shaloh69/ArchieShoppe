import { NotificationKind } from '@prisma/client';
import { prisma } from '../config/db';

// Phase 5D: notifications feed. Additive; written after the real event has already succeeded.
// A notification must never break the action that caused it, so notify() swallows its own
// failures (and logs them). Bodies never carry a pickup code (the buyer's code stays on the order).

export interface NotifyInput {
  userId: string;
  kind: NotificationKind;
  title: string;
  body: string;
  href?: string;
}

export async function notify(n: NotifyInput): Promise<void> {
  try {
    await prisma.notification.create({
      data: { userId: n.userId, kind: n.kind, title: n.title.slice(0, 191), body: n.body, href: n.href ?? null },
    });
  } catch (err) {
    console.error(`[notify] ${n.kind} for ${n.userId} failed (the action it describes already succeeded)`, err);
  }
}

export async function listNotifications(userId: string, opts: { unreadOnly?: boolean; limit?: number }) {
  const limit = Math.min(Math.max(opts.limit ?? 50, 1), 100);
  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId, ...(opts.unreadOnly ? { readAt: null } : {}) },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit,
    }),
    prisma.notification.count({ where: { userId, readAt: null } }),
  ]);
  return { notifications, unreadCount };
}

/** Marks one of the caller's own notifications read. null = not theirs / not found. */
export async function markRead(userId: string, id: string) {
  const own = await prisma.notification.findFirst({ where: { id, userId } });
  if (!own) return null;
  if (own.readAt) return own;
  return prisma.notification.update({ where: { id }, data: { readAt: new Date() } });
}

export async function markAllRead(userId: string): Promise<number> {
  const r = await prisma.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
  return r.count;
}
