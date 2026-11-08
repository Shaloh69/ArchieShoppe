import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { adminOnly } from '../middleware/adminOnly';
import * as chat from '../services/chatService';

/** /api/chat (Phase 5E E7, additive; docs/decisions/listing-chat.md). Live delivery is /ws/chat. */
const router = Router();

function invalid(res: Response, errors: unknown) {
  res.status(400).json({ message: 'Validation error', errors });
}

router.post('/threads', authenticate, async (req: AuthRequest, res: Response) => {
  const itemId = typeof req.body?.itemId === 'string' ? req.body.itemId : '';
  if (!itemId) return invalid(res, { itemId: ['Which listing?'] });
  const { thread, created } = await chat.openThread(req.user!.userId, itemId);
  res.status(created ? 201 : 200).json({ thread });
});

router.get('/threads', authenticate, async (req: AuthRequest, res: Response) => {
  res.json({ threads: await chat.myThreads(req.user!.userId) });
});

router.get('/unread', authenticate, async (req: AuthRequest, res: Response) => {
  // `threads` (additive, E7.2): the shop shows its Messages entry once the account has a conversation.
  const [unread, threads] = await Promise.all([chat.unreadTotal(req.user!.userId), chat.threadCount(req.user!.userId)]);
  res.json({ unread, threads });
});

router.get('/threads/:id/messages', authenticate, async (req: AuthRequest, res: Response) => {
  const before = typeof req.query.before === 'string' && !Number.isNaN(Date.parse(req.query.before)) ? new Date(req.query.before) : undefined;
  res.json(await chat.messages(req.params.id, req.user!.userId, before));
});

router.post('/threads/:id/messages', authenticate, async (req: AuthRequest, res: Response) => {
  const parsed = chat.sendSchema.safeParse(req.body ?? {});
  if (!parsed.success) return invalid(res, parsed.error.flatten().fieldErrors);
  try {
    res.status(201).json({ message: await chat.send(req.params.id, req.user!.userId, parsed.data) });
  } catch (e) {
    // The shared error handler sends only `message`; the client needs `code` to show the code warning, and `mutedUntil`.
    const x = e as Error & { status?: number; code?: string; mutedUntil?: Date };
    if (x.code === 'LOOKS_LIKE_CODE' || x.mutedUntil) {
      res.status(x.status ?? 400).json({ message: x.message, ...(x.code ? { code: x.code } : {}), ...(x.mutedUntil ? { mutedUntil: x.mutedUntil } : {}) });
      return;
    }
    throw e;
  }
});

router.post('/messages/:id/report', authenticate, async (req: AuthRequest, res: Response) => {
  const parsed = chat.reportSchema.safeParse(req.body ?? {});
  if (!parsed.success) return invalid(res, parsed.error.flatten().fieldErrors);
  res.json({ message: await chat.report(req.params.id, req.user!.userId, parsed.data.reason) });
});

router.get('/blocks', authenticate, async (req: AuthRequest, res: Response) => {
  res.json({ blocks: await chat.myBlocks(req.user!.userId) });
});

router.post('/blocks', authenticate, async (req: AuthRequest, res: Response) => {
  const userId = typeof req.body?.userId === 'string' ? req.body.userId : '';
  if (!userId) return invalid(res, { userId: ['Who?'] });
  res.json(await chat.block(req.user!.userId, userId));
});

router.delete('/blocks/:userId', authenticate, async (req: AuthRequest, res: Response) => {
  res.json(await chat.unblock(req.user!.userId, req.params.userId));
});

// ─── Admin moderation ─────────────────────────────────────────────────────────

router.get('/admin/reports', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  res.json(await chat.adminReports(req.query.status === 'done' ? 'done' : 'open'));
});

router.get('/admin/threads/:id', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  res.json(await chat.adminThread(req.params.id));
});

router.post('/admin/messages/:id/hide', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  res.json({ message: await chat.hide(req.params.id, req.user!.userId) });
});

router.post('/admin/messages/:id/dismiss', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  res.json({ message: await chat.dismiss(req.params.id, req.user!.userId) });
});

router.post('/admin/users/:id/mute', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const parsed = chat.muteSchema.safeParse(req.body ?? {});
  if (!parsed.success) return invalid(res, parsed.error.flatten().fieldErrors);
  res.json(await chat.mute(req.params.id, req.user!.userId, parsed.data.hours));
});

router.post('/admin/users/:id/unmute', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  res.json(await chat.unmute(req.params.id, req.user!.userId));
});

export default router;
