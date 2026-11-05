import { expect, test } from '../works/_works';

/**
 * GET /api/items/summary (Phase 5D, additive; docs/decisions/items-summary.md, pages/shop-home).
 * Public; counts over ACTIVE items only. Shape; every count equals the matching browse `total`; a listing activated by
 * the admin moves the total, its category and the bands at or above its price, and a draft (not ACTIVE) moves nothing;
 * nothing private in the answer.
 */
test.describe.configure({ mode: 'serial', timeout: 180_000 });

const BANDS = [100, 300, 500, 1000];

test('public, the right shape, and nothing private', async ({ api }) => {
  const r = await api.get('/api/items/summary');
  expect(r.status()).toBe(200);
  const s = await r.json();
  expect(Object.keys(s).sort()).toEqual(['categories', 'priceBuckets', 'total']);
  expect(typeof s.total).toBe('number');
  expect(s.priceBuckets.map((b: any) => b.max)).toEqual(BANDS);
  for (const c of s.categories) expect(Object.keys(c).sort()).toEqual(['count', 'name']);
  const text = JSON.stringify(s);
  for (const word of ['sellerCode', 'personalCode', 'email', 'sellerId', 'walletBalance']) expect(text).not.toContain(word);
});

test('every count equals the browse total for the same filter', async ({ api }) => {
  const s = await (await api.get('/api/items/summary')).json();
  const total = async (q: string) => (await (await api.get(`/api/items?limit=1${q}`)).json()).total;
  expect(s.total).toBe(await total(''));
  for (const c of s.categories) expect(c.count, c.name).toBe(await total(`&category=${encodeURIComponent(c.name)}`));
  for (const b of s.priceBuckets) expect(b.count, `<= ${b.max}`).toBe(await total(`&maxPrice=${b.max}`));
  expect(s.categories.reduce((n: number, c: any) => n + c.count, 0)).toBe(s.total);
});

test('an activated listing moves the counts; a draft does not', async ({ api, seller, world }) => {
  const before = await (await api.get('/api/items/summary')).json();
  await world.listItem(seller, { title: 'Summary draft', price: 250, category: 'Shoes', draft: true });
  const afterDraft = await (await api.get('/api/items/summary')).json();
  expect(afterDraft).toEqual(before);

  await world.listItem(seller, { title: 'Summary audit item', price: 250, category: 'Shoes' });
  const after = await (await api.get('/api/items/summary')).json();
  expect(after.total).toBe(before.total + 1);
  const shoes = (x: any) => x.categories.find((c: any) => c.name === 'Shoes')?.count ?? 0;
  expect(shoes(after)).toBe(shoes(before) + 1);
  for (const [i, max] of BANDS.entries()) expect(after.priceBuckets[i].count, `<= ${max}`).toBe(before.priceBuckets[i].count + (250 <= max ? 1 : 0));
});
