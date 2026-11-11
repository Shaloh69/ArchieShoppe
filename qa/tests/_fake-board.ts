import WebSocket from 'ws';
import { espSecret } from './api-audit/_helpers';
import { API_URL, db } from './works/_works';

/**
 * A pretend locker board on /ws/esp under the slot's real device id, so the API's UNLOCK_SLOT is DELIVERED and the opening counts as
 * real (a pickup that sets pickedUpAt, a drop-off, a collection). `unlocks` lists the slots the API told it to open.
 */
export async function fakeBoard(slotId: string) {
  const slot = await db().lockerSlot.findUniqueOrThrow({ where: { slotId }, select: { kioskDevice: { select: { deviceId: true } } } });
  const deviceId = slot.kioskDevice?.deviceId ?? 'Kiosk-1';
  const ws = new WebSocket(`${API_URL.replace(/^http/, 'ws')}/ws/esp?deviceId=${encodeURIComponent(deviceId)}`, {
    headers: { Authorization: `Bearer ${espSecret()}` },
  });
  const unlocks: string[] = [];
  ws.on('message', (raw) => {
    const m = JSON.parse(raw.toString());
    if (m.type === 'UNLOCK_SLOT') unlocks.push(m.slotId);
  });
  await new Promise<void>((resolve, reject) => {
    ws.once('open', () => resolve());
    ws.once('error', reject);
  });
  await new Promise((r) => setTimeout(r, 300));
  return {
    unlocks,
    close: async () => {
      if (ws.readyState === WebSocket.CLOSED) return;
      await new Promise<void>((r) => {
        ws.once('close', () => r());
        ws.close();
      });
    },
  };
}

/** Runs `fn` with a board connected for `slotId`, closing it after. */
export async function withBoard<T>(slotId: string, fn: (board: { unlocks: string[] }) => Promise<T>): Promise<T> {
  const board = await fakeBoard(slotId);
  try {
    return await fn(board);
  } finally {
    await board.close();
  }
}

/**
 * Test cleanup (Phase 5E E11.22): DELETE /api/items/:id keeps a dropped-off or photographed listing in its locker, awaiting
 * collection, because the item is physically inside. A spec's throwaway listing has nothing inside, so after its DELETE this takes
 * it out of the locker in the dev DB and frees the locker unless someone still rents it.
 */
export async function releaseTestListing(itemId: string) {
  const item = await db().item.findUnique({ where: { id: itemId }, select: { slotId: true, awaitingCollectionSince: true } });
  if (!item?.slotId || !item.awaitingCollectionSince) return;
  await db().item.update({ where: { id: itemId }, data: { slotId: null, awaitingCollectionSince: null } });
  const rented = await db().lockerSubscription.count({ where: { activeSlotId: item.slotId } });
  if (!rented) await db().lockerSlot.update({ where: { slotId: item.slotId }, data: { status: 'EMPTY' } });
}
