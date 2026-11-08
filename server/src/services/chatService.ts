import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/db';
import { createAuditLog } from '../utils/audit';
import { broadcastToAdmins } from '../ws/broadcaster';
import { sendToUsers } from '../ws/chatHandler';
import { notify } from './notificationService';

/**
 * Live chat on listings (Phase 5E E7, docs/decisions/listing-chat.md): one thread per (listing, buyer); REST sends, /ws/chat
 * delivers. Only the two parties read a thread; blocks, admin mutes, a DB-counted rate limit and a code-shaped-word warning are
 * enforced here, before anything is stored.
 */

const err = (status: number, message: string, extra: object = {}) => Object.assign(new Error(message), { status, ...extra });

export const RATE_PER_MINUTE = 20;
const CODE_CHARS = new Set('ABCDEFGHJKLMNPQRSTUVWXYZ23456789');
export const CODE_WARNING =
  'This looks like a pickup or seller code. Anyone with the code can open the locker. Send it only if you are sure.';

export const sendSchema = z.object({
  body: z.string().trim().min(1, 'Write a message').max(1000, 'Keep it under 1000 characters'),
  confirmCode: z.boolean().optional(),
});
export const reportSchema = z.object({ reason: z.string().trim().min(3, 'Say what is wrong').max(300) });
export const muteSchema = z.object({ hours: z.number().int().min(1).max(24 * 30) });

/** A word of exactly 6 code characters with at least one letter and one digit, e.g. "K7Q4MX" (any case). */
export function looksLikeCode(text: string): boolean {
  for (const word of text.match(/[A-Za-z0-9]+/g) ?? []) {
    if (word.length !== 6) continue;
    const up = word.toUpperCase();
    if ([...up].every((c) => CODE_CHARS.has(c)) && /\d/.test(up) && /[A-Z]/.test(up)) return true;
  }
  return false;
}

const PERSON = { select: { id: true, fullName: true, avatarUrl: true } } as const;
const ITEM = { select: { id: true, title: true, price: true, imageUrl: true, status: true, sellerId: true } } as const;

type Viewer = { userId: string; role?: string };

async function blockedBetween(a: string, b: string) {
  return !!(await prisma.chatBlock.findFirst({
    where: { OR: [{ blockerId: a, blockedId: b }, { blockerId: b, blockedId: a }] },
    select: { id: true },
  }));
}

/** The thread, if the viewer is one of its two parties (else 403; 404 when it does not exist). */
async function partyThread(threadId: string, userId: string) {
  const t = await prisma.chatThread.findUnique({ where: { id: threadId } });
  if (!t) throw err(404, 'Conversation not found');
  if (t.buyerId !== userId && t.sellerId !== userId) throw err(403, 'Access denied');
  return t;
}

/** What a viewer may see of a message: a hidden one has no body. */
function shown<T extends { body: string; hiddenAt: Date | null }>(m: T) {
  return m.hiddenAt ? { ...m, body: '' } : m;
}

export async function openThread(userId: string, itemId: string) {
  const item = await prisma.item.findUnique({ where: { id: itemId }, select: { id: true, sellerId: true, status: true } });
  if (!item || item.status === 'DRAFT' || item.status === 'REMOVED') throw err(404, 'Listing not found');
  if (item.sellerId === userId) throw err(400, 'This is your own listing');
  const existing = await prisma.chatThread.findUnique({ where: { itemId_buyerId: { itemId, buyerId: userId } } });
  if (existing) return { thread: existing, created: false };
  if (await blockedBetween(userId, item.sellerId)) throw err(403, 'You cannot message this seller');
  try {
    const thread = await prisma.chatThread.create({ data: { itemId, buyerId: userId, sellerId: item.sellerId } });
    return { thread, created: true };
  } catch (e) {
    // Two taps at once: the unique (itemId, buyerId) keeps one thread; return it.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return { thread: await prisma.chatThread.findUniqueOrThrow({ where: { itemId_buyerId: { itemId, buyerId: userId } } }), created: false };
    }
    throw e;
  }
}

async function unreadIn(thread: { id: string; buyerId: string; sellerId: string; buyerReadAt: Date | null; sellerReadAt: Date | null }, userId: string) {
  const readAt = userId === thread.buyerId ? thread.buyerReadAt : thread.sellerReadAt;
  return prisma.chatMessage.count({
    where: { threadId: thread.id, senderId: { not: userId }, ...(readAt ? { createdAt: { gt: readAt } } : {}) },
  });
}

export async function myThreads(userId: string) {
  const threads = await prisma.chatThread.findMany({
    where: { OR: [{ buyerId: userId }, { sellerId: userId }] },
    orderBy: [{ lastMessageAt: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }],
    take: 100,
    include: {
      item: ITEM,
      buyer: PERSON,
      seller: PERSON,
      messages: { orderBy: { createdAt: 'desc' }, take: 1 },
    },
  });
  const blocks = await prisma.chatBlock.findMany({ where: { OR: [{ blockerId: userId }, { blockedId: userId }] } });
  return Promise.all(
    threads.map(async ({ messages, ...t }) => {
      const other = t.buyerId === userId ? t.seller : t.buyer;
      return {
        ...t,
        role: t.buyerId === userId ? ('BUYER' as const) : ('SELLER' as const),
        other,
        lastMessage: messages[0] ? shown(messages[0]) : null,
        unread: await unreadIn(t, userId),
        blockedByMe: blocks.some((b) => b.blockerId === userId && b.blockedId === other.id),
        blockedMe: blocks.some((b) => b.blockerId === other.id && b.blockedId === userId),
      };
    }),
  );
}

export function threadCount(userId: string) {
  return prisma.chatThread.count({ where: { OR: [{ buyerId: userId }, { sellerId: userId }] } });
}

export async function unreadTotal(userId: string) {
  const threads = await prisma.chatThread.findMany({ where: { OR: [{ buyerId: userId }, { sellerId: userId }] } });
  let total = 0;
  for (const t of threads) total += await unreadIn(t, userId);
  return total;
}

/** A thread's messages (oldest first, the last 200 or those before `before`); reading them marks the thread read. */
export async function messages(threadId: string, userId: string, before?: Date) {
  const t = await partyThread(threadId, userId);
  const rows = await prisma.chatMessage.findMany({
    where: { threadId, ...(before ? { createdAt: { lt: before } } : {}) },
    orderBy: { createdAt: 'desc' },
    take: 200,
  });
  const at = new Date();
  await prisma.chatThread.update({ where: { id: threadId }, data: userId === t.buyerId ? { buyerReadAt: at } : { sellerReadAt: at } });
  sendToUsers([t.buyerId, t.sellerId], { type: 'CHAT_READ', threadId, readerId: userId, at });
  const thread = await prisma.chatThread.findUniqueOrThrow({ where: { id: threadId }, include: { item: ITEM, buyer: PERSON, seller: PERSON } });
  const other = thread.buyerId === userId ? thread.seller : thread.buyer;
  return {
    thread: { ...thread, role: thread.buyerId === userId ? 'BUYER' : 'SELLER', other },
    messages: rows.reverse().map(shown),
    blockedByMe: !!(await prisma.chatBlock.findFirst({ where: { blockerId: userId, blockedId: other.id } })),
    blockedMe: !!(await prisma.chatBlock.findFirst({ where: { blockerId: other.id, blockedId: userId } })),
  };
}

export async function send(threadId: string, userId: string, input: z.infer<typeof sendSchema>) {
  const t = await partyThread(threadId, userId);
  const other = t.buyerId === userId ? t.sellerId : t.buyerId;
  const me = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { chatMutedUntil: true } });
  if (me.chatMutedUntil && me.chatMutedUntil > new Date()) {
    throw err(403, `An admin muted your chat until ${me.chatMutedUntil.toISOString()}`, { mutedUntil: me.chatMutedUntil });
  }
  if (await blockedBetween(userId, other)) throw err(403, 'You cannot message this person');
  const recent = await prisma.chatMessage.count({ where: { senderId: userId, createdAt: { gt: new Date(Date.now() - 60_000) } } });
  if (recent >= RATE_PER_MINUTE) throw err(429, 'You are sending messages too fast. Wait a minute and try again.');
  if (!input.confirmCode && looksLikeCode(input.body)) throw err(409, CODE_WARNING, { code: 'LOOKS_LIKE_CODE' });

  const otherReadAt = other === t.buyerId ? t.buyerReadAt : t.sellerReadAt;
  const otherWasCaughtUp = (await prisma.chatMessage.count({
    where: { threadId, senderId: userId, ...(otherReadAt ? { createdAt: { gt: otherReadAt } } : {}) },
  })) === 0;

  const now = new Date();
  const [message] = await prisma.$transaction([
    prisma.chatMessage.create({ data: { threadId, senderId: userId, body: input.body } }),
    prisma.chatThread.update({
      where: { id: threadId },
      data: { lastMessageAt: now, ...(userId === t.buyerId ? { buyerReadAt: now } : { sellerReadAt: now }) },
    }),
  ]);
  sendToUsers([t.buyerId, t.sellerId], { type: 'CHAT_MESSAGE', threadId, message });

  // One notification per burst: only when the recipient had read everything this sender sent before.
  if (otherWasCaughtUp) {
    const [sender, item] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { fullName: true } }),
      prisma.item.findUnique({ where: { id: t.itemId }, select: { title: true } }),
    ]);
    await notify({
      userId: other,
      kind: 'CHAT_MESSAGE',
      title: `New message from ${sender?.fullName ?? 'someone'}`,
      body: `About “${item?.title ?? 'a listing'}”. Open Messages to reply.`,
      href: `/messages?thread=${threadId}`,
    });
  }
  return message;
}

export async function report(messageId: string, userId: string, reason: string) {
  const m = await prisma.chatMessage.findUnique({ where: { id: messageId }, include: { thread: true } });
  if (!m) throw err(404, 'Message not found');
  if (m.thread.buyerId !== userId && m.thread.sellerId !== userId) throw err(403, 'Access denied');
  if (m.senderId === userId) throw err(400, 'You cannot report your own message');
  const claimed = await prisma.chatMessage.updateMany({
    where: { id: messageId, reportedAt: null },
    data: { reportedAt: new Date(), reportedById: userId, reportReason: reason },
  });
  if (claimed.count === 0) throw err(409, 'This message was already reported');
  await createAuditLog('ADMIN', userId, messageId, 'CHAT_MESSAGE_REPORTED', { reason, threadId: m.threadId });
  broadcastToAdmins({ type: 'CHAT_REPORT', messageId, threadId: m.threadId });
  return prisma.chatMessage.findUniqueOrThrow({ where: { id: messageId } });
}

export async function block(userId: string, blockedId: string) {
  if (blockedId === userId) throw err(400, 'You cannot block yourself');
  if (!(await prisma.user.findUnique({ where: { id: blockedId }, select: { id: true } }))) throw err(404, 'User not found');
  await prisma.chatBlock.upsert({
    where: { blockerId_blockedId: { blockerId: userId, blockedId } },
    update: {},
    create: { blockerId: userId, blockedId },
  });
  return { blocked: true };
}

export async function unblock(userId: string, blockedId: string) {
  await prisma.chatBlock.deleteMany({ where: { blockerId: userId, blockedId } });
  return { blocked: false };
}

export async function myBlocks(userId: string) {
  return prisma.chatBlock.findMany({ where: { blockerId: userId }, include: { blocked: PERSON }, orderBy: { createdAt: 'desc' } });
}

// ─── Admin moderation ─────────────────────────────────────────────────────────

export async function adminReports(status: 'open' | 'done' = 'open') {
  const where: Prisma.ChatMessageWhereInput =
    status === 'open'
      ? { reportedAt: { not: null }, reportDismissedAt: null, hiddenAt: null }
      : { reportedAt: { not: null }, OR: [{ reportDismissedAt: { not: null } }, { hiddenAt: { not: null } }] };
  const rows = await prisma.chatMessage.findMany({
    where,
    orderBy: { reportedAt: 'desc' },
    take: 100,
    include: {
      sender: { select: { id: true, fullName: true, email: true, chatMutedUntil: true } },
      reportedBy: { select: { id: true, fullName: true, email: true } },
      thread: { include: { item: { select: { id: true, title: true } } } },
    },
  });
  return { reports: rows };
}

export async function adminThread(threadId: string) {
  const thread = await prisma.chatThread.findUnique({
    where: { id: threadId },
    include: { item: ITEM, buyer: PERSON, seller: PERSON, messages: { orderBy: { createdAt: 'asc' }, take: 500 } },
  });
  if (!thread) throw err(404, 'Conversation not found');
  return { thread };
}

async function moderate(messageId: string, adminId: string, action: 'hide' | 'dismiss') {
  const m = await prisma.chatMessage.findUnique({ where: { id: messageId }, include: { thread: true } });
  if (!m) throw err(404, 'Message not found');
  const data = action === 'hide' ? { hiddenAt: new Date(), hiddenById: adminId } : { reportDismissedAt: new Date() };
  const claimed = await prisma.chatMessage.updateMany({
    where: { id: messageId, hiddenAt: null, ...(action === 'dismiss' ? { reportDismissedAt: null } : {}) },
    data,
  });
  if (claimed.count === 0) throw err(409, action === 'hide' ? 'This message is already hidden' : 'This report was already dealt with');
  await createAuditLog('ADMIN', adminId, messageId, action === 'hide' ? 'CHAT_MESSAGE_HIDDEN' : 'CHAT_REPORT_DISMISSED', { threadId: m.threadId });
  if (action === 'hide') sendToUsers([m.thread.buyerId, m.thread.sellerId], { type: 'CHAT_HIDDEN', threadId: m.threadId, messageId });
  return prisma.chatMessage.findUniqueOrThrow({ where: { id: messageId } });
}

export const hide = (id: string, adminId: string) => moderate(id, adminId, 'hide');
export const dismiss = (id: string, adminId: string) => moderate(id, adminId, 'dismiss');

export async function mute(userId: string, adminId: string, hours: number) {
  if (!(await prisma.user.findUnique({ where: { id: userId }, select: { id: true } }))) throw err(404, 'User not found');
  const until = new Date(Date.now() + hours * 3_600_000);
  await prisma.user.update({ where: { id: userId }, data: { chatMutedUntil: until } });
  await createAuditLog('ADMIN', adminId, userId, 'CHAT_MUTED', { hours, until });
  return { userId, chatMutedUntil: until };
}

export async function unmute(userId: string, adminId: string) {
  if (!(await prisma.user.findUnique({ where: { id: userId }, select: { id: true } }))) throw err(404, 'User not found');
  await prisma.user.update({ where: { id: userId }, data: { chatMutedUntil: null } });
  await createAuditLog('ADMIN', adminId, userId, 'CHAT_UNMUTED', null);
  return { userId, chatMutedUntil: null };
}
