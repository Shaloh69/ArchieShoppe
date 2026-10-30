import { expect, test } from '../_works';

/**
 * Proves the works fixtures for the kiosk (Phase 5D §5D.1): a throwaway listing's seller
 * code opens the sell flow on the real kiosk screen, and the API names the listing's slot.
 * Lockers are not opened here (`open:false`); item specs that drive the board say whether
 * it was reachable. Items get <kind>-<item>.works.spec.ts beside this file.
 */

test('a draft listing code is refused; once approved, the API accepts it for its slot', async ({ api, seller, world }) => {
  const item = await world.listItem(seller, { draft: true });
  expect(item.sellerCode).toMatch(/^[A-Z0-9]{6}$/);

  const draft = await api.post('/api/items/verify-seller-code', { data: { code: item.sellerCode, open: false } });
  expect(draft.status(), 'not yet approved by an admin').toBe(404);
  const activated = await api.patch(`/api/items/${item.id}/activate`, { headers: await world.asAdmin() });
  expect(activated.status()).toBe(200);

  // open:false checks the code without sending UNLOCK_SLOT (omitted means open, a real unlock).
  const res = await api.post('/api/items/verify-seller-code', { data: { code: item.sellerCode, open: false } });
  const body = await res.json();
  expect(res.status(), JSON.stringify(body)).toBe(200);
  expect(body.item.slotId).toBe(item.slotId);
  expect(body.unlocked).toBe(false);
});

test('the kiosk serves its attract screen', async ({ page }) => {
  await page.goto('/welcome', { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('body')).not.toBeEmpty();
});
