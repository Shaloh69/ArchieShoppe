import { db, expect, test } from '../works/_works';

/**
 * Phase 5E E8.4 (owner 2026-11-10: "Also add Edit Listing in the Listing Page in Users so that they can add more stock, change price
 * etc"): PATCH /api/items/:id, the seller's own listing (title, description, price, category, condition), against the real API and
 * DB. Stock is added through the existing restock (it records the opening at the locker); the edit form links to it.
 * docs/decisions/listing-edit.md.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

const edit = (api: any, id: string, headers: Record<string, string> | undefined, data: unknown) => api.patch(`/api/items/${id}`, { headers, data });

test('auth, ownership and validation', async ({ api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Edit me', price: 100 });
  expect((await edit(api, item.id, undefined, { price: 120 })).status()).toBe(401);
  expect((await edit(api, item.id, buyer.headers, { price: 120 })).status()).toBe(403);
  expect((await edit(api, 'does-not-exist', seller.headers, { price: 120 })).status()).toBe(404);
  for (const bad of [{}, { title: 'ab' }, { price: -5 }, { price: 0 }, { price: 100001 }, { condition: 'BROKEN' }, { description: 'short' }]) {
    expect((await edit(api, item.id, seller.headers, bad)).status(), JSON.stringify(bad)).toBe(400);
  }
  expect(Number((await db().item.findUniqueOrThrow({ where: { id: item.id } })).price)).toBe(100);
});

test('the seller edits title, description, price, category and condition; audited from -> to', async ({ api, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Old title for edit', price: 100 });
  const since = new Date(Date.now() - 1000);
  const res = await edit(api, item.id, seller.headers, {
    title: 'Casio fx-991ES Plus, with cover',
    description: 'Works perfectly, cover included, a small scratch on the back.',
    price: 85.5,
    category: 'Accessories',
    condition: 'LIKE_NEW',
  });
  expect(res.status(), await res.text()).toBe(200);
  const { item: out } = await res.json();
  expect(out).toMatchObject({ id: item.id, title: 'Casio fx-991ES Plus, with cover', category: 'Accessories', condition: 'LIKE_NEW' });
  expect(Number(out.price)).toBe(85.5);
  expect(out.sellerCode).toBeUndefined(); // never echoed beyond what the seller's own reads show
  const row = await db().item.findUniqueOrThrow({ where: { id: item.id } });
  expect(Number(row.price)).toBe(85.5);
  const audit = await db().auditLog.findFirst({ where: { entity: item.id, action: 'ITEM_EDITED', createdAt: { gte: since } } });
  expect(audit?.metadata).toMatchObject({ price: { from: 100, to: 85.5 }, title: { from: 'Old title for edit', to: 'Casio fx-991ES Plus, with cover' } });
  // The item page shows the new values to everyone.
  const pub = await (await api.get(`/api/items/${item.id}`)).json();
  expect(pub.item.title).toBe('Casio fx-991ES Plus, with cover');
});

test('a price change never touches an order already placed; the next buyer pays the new price', async ({ api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Stocked edit', price: 100 });
  await db().item.update({ where: { id: item.id }, data: { stock: 3 } }); // three units in the locker (E5)
  await world.fund(buyer, 600);
  const first = await world.buy(buyer, item.id);
  const firstAmount = Number((await db().order.findUniqueOrThrow({ where: { id: first.id } })).amount);
  expect((await edit(api, item.id, seller.headers, { price: 150 })).status()).toBe(200);
  expect(Number((await db().order.findUniqueOrThrow({ where: { id: first.id } })).amount)).toBe(firstAmount);
  const second = await world.buy(buyer, item.id);
  const secondAmount = Number((await db().order.findUniqueOrThrow({ where: { id: second.id } })).amount);
  expect(secondAmount).toBeGreaterThan(firstAmount);
  expect(secondAmount / firstAmount).toBeCloseTo(1.5, 1);
});

test('once bought out, sold or removed the listing cannot be edited', async ({ api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Bought then edit', price: 90 });
  await world.fund(buyer, 300);
  await world.buy(buyer, item.id); // one unit: the listing is PENDING now
  const res = await edit(api, item.id, seller.headers, { price: 10 });
  expect(res.status()).toBe(409);
  expect(Number((await db().item.findUniqueOrThrow({ where: { id: item.id } })).price)).toBe(90);
});

test('"add more stock" on a single-unit listing still for sale: restock makes it stocked (1 + added); a bought one cannot', async ({ api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Single becomes stocked', price: 60 });
  expect((await db().item.findUniqueOrThrow({ where: { id: item.id } })).stock).toBeNull();
  const res = await api.post(`/api/items/${item.id}/restock`, { headers: seller.headers, data: { add: 2 } });
  expect(res.status(), await res.text()).toBe(200);
  expect((await db().item.findUniqueOrThrow({ where: { id: item.id } })).stock).toBe(3);
  const other = await world.listItem(seller, { title: 'Single bought, no restock', price: 60 });
  await world.fund(buyer, 200);
  await world.buy(buyer, other.id);
  expect((await api.post(`/api/items/${other.id}/restock`, { headers: seller.headers, data: { add: 2 } })).status()).toBe(409);
});
