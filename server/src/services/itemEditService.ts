import { z } from 'zod';
import { prisma } from '../config/db';
import { createAuditLog } from '../utils/audit';
import { updateItemSchema } from './itemService';
import { withoutSellerCode } from '../utils/sellerCode';

/**
 * The seller edits their own listing (Phase 5E E8.4, owner 2026-11-10; docs/decisions/listing-edit.md). Title, description, price,
 * category, condition; while DRAFT or ACTIVE only. Orders keep the amount they were bought at; stock goes through restock.
 */

const err = (status: number, message: string) => Object.assign(new Error(message), { status });
const EDITABLE = new Set(['DRAFT', 'ACTIVE']);

export async function editItem(itemId: string, sellerId: string, body: unknown) {
  const parsed = updateItemSchema.safeParse(body ?? {});
  if (!parsed.success) throw Object.assign(new z.ZodError(parsed.error.issues));
  const data = Object.fromEntries(Object.entries(parsed.data).filter(([, v]) => v !== undefined)) as z.infer<typeof updateItemSchema>;
  if (Object.keys(data).length === 0) throw err(400, 'Nothing to change');

  const item = await prisma.item.findUnique({ where: { id: itemId } });
  if (!item) throw err(404, 'Item not found');
  if (item.sellerId !== sellerId) throw err(403, 'Only the seller can edit this listing');
  if (!EDITABLE.has(item.status)) throw err(409, 'This listing can no longer be edited (it is bought, sold or removed)');

  const changes: Record<string, { from: unknown; to: unknown }> = {};
  for (const [k, v] of Object.entries(data)) {
    const before = (item as Record<string, unknown>)[k];
    const from = k === 'price' ? Number(before) : before;
    if (from !== v) changes[k] = { from, to: v };
  }
  if (Object.keys(changes).length === 0) return withoutSellerCode(item);

  // Conditional on the status so a purchase landing at the same moment wins: a bought listing is not changed under its buyer.
  const done = await prisma.item.updateMany({ where: { id: itemId, status: { in: ['DRAFT', 'ACTIVE'] } }, data });
  if (done.count === 0) throw err(409, 'This listing can no longer be edited (it is bought, sold or removed)');
  await createAuditLog('ORDER', sellerId, itemId, 'ITEM_EDITED', changes);
  return withoutSellerCode(await prisma.item.findUniqueOrThrow({ where: { id: itemId } }));
}
