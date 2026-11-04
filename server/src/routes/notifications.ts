import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import * as notificationService from '../services/notificationService';

const router = Router();

// GET /api/notifications?unread=1&limit=50 -> { notifications[], unreadCount }  (the caller's own, newest first)
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  const limit = Number.parseInt(String(req.query.limit ?? ''), 10);
  const result = await notificationService.listNotifications(req.user!.userId, {
    unreadOnly: req.query.unread === '1' || req.query.unread === 'true',
    limit: Number.isFinite(limit) ? limit : undefined,
  });
  res.json(result);
});

// POST /api/notifications/read-all -> { updated }
router.post('/read-all', authenticate, async (req: AuthRequest, res: Response) => {
  const updated = await notificationService.markAllRead(req.user!.userId);
  res.json({ updated });
});

// POST /api/notifications/:id/read -> { notification }; 404 when it is not the caller's
router.post('/:id/read', authenticate, async (req: AuthRequest, res: Response) => {
  const notification = await notificationService.markRead(req.user!.userId, req.params.id);
  if (!notification) {
    res.status(404).json({ message: 'Notification not found' });
    return;
  }
  res.json({ notification });
});

export default router;
