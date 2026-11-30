import path from 'path';
import crypto from 'crypto';
import { Router, Response } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { authenticate, AuthRequest } from '../middleware/auth';
import { adminOnly } from '../middleware/adminOnly';
import { prisma } from '../config/db';
import { upload } from '../utils/upload';
import { saveMedia } from '../utils/storage';
import { createAuditLog } from '../utils/audit';
import * as accountStatus from '../services/accountStatusService';

const router = Router();

const updateProfileSchema = z.object({
  fullName: z.string().min(2).max(100).optional(),
  newPassword: z.string().min(8).optional(),
  avatarUrl: z.string().url().optional(),
});

const adminUpdateUserSchema = z.object({
  role: z.enum(['BUYER', 'SELLER', 'ADMIN']).optional(),
  isVerified: z.boolean().optional(),
});

router.get('/admin/all', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const skip = (page - 1) * limit;

  // Phase 5E E8.3 (additive): ?status=deactivated|active filters; each row carries deactivatedAt.
  const where =
    req.query.status === 'deactivated'
      ? { deactivatedAt: { not: null }, deletedAt: null }
      : req.query.status === 'active'
        ? { deactivatedAt: null, deletedAt: null }
        : req.query.status === 'deleted'
          ? { deletedAt: { not: null } }
          : {};

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        walletBalance: true,
        isVerified: true,
        createdAt: true,
        deactivatedAt: true,
        deactivatedUntil: true,
        deletedAt: true,
        _count: { select: { items: true, buyerOrders: true, sellerOrders: true } },
      },
    }),
  ]);

  res.json({ total, page, limit, users });
});

router.get('/admin/:id', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.params.id },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      walletBalance: true,
      isVerified: true,
      createdAt: true,
      items: {
        select: { id: true, title: true, status: true },
        orderBy: { createdAt: 'desc' },
        take: 10,
      },
      buyerOrders: {
        select: { id: true, status: true, amount: true },
        orderBy: { createdAt: 'desc' },
        take: 10,
      },
    },
  });
  if (!user) {
    res.status(404).json({ message: 'User not found' });
    return;
  }
  // Phase 5E E8.3 (additive): the account's status, every change with its reason, and what stays open at deactivation.
  const [status, statusChanges, open] = await Promise.all([
    prisma.user.findUnique({ where: { id: user.id }, select: { deactivatedAt: true, deactivationReason: true, deactivatedBy: true, deactivatedUntil: true, deletedAt: true } }),
    accountStatus.statusHistory(user.id),
    accountStatus.openAtDeactivation(user.id),
  ]);
  res.json({ user: { ...user, ...status, statusChanges, open } });
});

// Phase 5E E8.3: deactivate / reactivate with a reason (admin only). docs/decisions/admin-lockers-revamp.md.
router.post('/admin/:id/deactivate', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  // 2026-12-01 (additive): optional durationHours (24, 168, 720, 8760) makes it a temporary deactivation that ends by itself.
  const change = await accountStatus.deactivate(req.params.id, req.user!.userId, (req.body ?? {}).reason, (req.body ?? {}).durationHours);
  res.json({ change });
});

router.post('/admin/:id/reactivate', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const change = await accountStatus.reactivate(req.params.id, req.user!.userId, (req.body ?? {}).reason);
  res.json({ change });
});

// Owner 2026-11-10: complete deletion (deactivated first, wallet zero, nothing open, the email typed). See deleteAccount.
router.post('/admin/:id/delete', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const body = req.body ?? {};
  const result = await accountStatus.deleteAccount(req.params.id, req.user!.userId, body.reason, body.confirmEmail);
  res.json(result);
});

router.patch('/admin/:id', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const parsed = adminUpdateUserSchema.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({ message: 'Validation error', errors: parsed.error.flatten().fieldErrors });
    return;
  }
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: parsed.data,
    select: { id: true, email: true, fullName: true, role: true, isVerified: true },
  });
  await createAuditLog('ADMIN', req.user!.userId, req.params.id, 'USER_UPDATED', parsed.data);
  res.json({ user });
});

// Upload avatar photo — multipart/form-data with field "avatar"
router.post(
  '/me/avatar',
  authenticate,
  upload.single('avatar'),
  async (req: AuthRequest, res: Response) => {
    if (!req.file) {
      res.status(400).json({ message: 'No image file provided' });
      return;
    }
    // Store under profiles/ (local disk by default; see utils/storage.ts)
    const ext = path.extname(req.file.originalname).toLowerCase() || '.jpg';
    const name = `profiles/${crypto.randomBytes(12).toString('hex')}${ext}`;
    let avatarUrl: string;
    try {
      avatarUrl = await saveMedia(name, req.file.buffer, req.file.mimetype);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(500).json({ message: `Upload failed: ${message}` });
      return;
    }

    const user = await prisma.user.update({
      where: { id: req.user!.userId },
      data: { avatarUrl },
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        role: true,
        walletBalance: true,
        isVerified: true,
      },
    });
    res.json({ user });
  },
);

// Upgrade current user to SELLER
router.patch('/me/role', authenticate, async (req: AuthRequest, res: Response) => {
  const current = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    select: { role: true },
  });
  if (!current) {
    res.status(404).json({ message: 'User not found' });
    return;
  }
  if (current.role !== 'BUYER') {
    res.status(400).json({ message: 'Role upgrade only available for BUYER accounts' });
    return;
  }
  const user = await prisma.user.update({
    where: { id: req.user!.userId },
    data: { role: 'SELLER' },
    select: {
      id: true,
      email: true,
      fullName: true,
      avatarUrl: true,
      role: true,
      walletBalance: true,
      isVerified: true,
    },
  });
  await createAuditLog('ADMIN', req.user!.userId, req.user!.userId, 'ROLE_UPGRADED', {
    newRole: 'SELLER',
  });
  res.json({ user });
});

router.patch('/me', authenticate, async (req: AuthRequest, res: Response) => {
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({ message: 'Validation error', errors: parsed.error.flatten().fieldErrors });
    return;
  }
  const { fullName, newPassword, avatarUrl } = parsed.data;
  const updateData: Record<string, unknown> = {};
  if (fullName) updateData['fullName'] = fullName;
  if (avatarUrl) updateData['avatarUrl'] = avatarUrl;
  if (newPassword) {
    updateData['passwordHash'] = await bcrypt.hash(newPassword, 12);
  }

  const user = await prisma.user.update({
    where: { id: req.user!.userId },
    data: updateData,
    select: {
      id: true,
      email: true,
      fullName: true,
      avatarUrl: true,
      role: true,
      walletBalance: true,
      isVerified: true,
    },
  });
  res.json({ user });
});

export default router;
