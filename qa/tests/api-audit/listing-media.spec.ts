import { db, expect, test } from '../works/_works';
import { fakeVideo, listingPhotos, withPhotos, type UploadFile } from '../_listing-media';

/**
 * Phase 5E E11.3, POST /api/items photos and video (owner 2026-11-07: "Images should be mandatory, at least 3. Video is only
 * optional"; docs/decisions/listing-photos-video.md). Owner-directed contract change: fewer than 3 photos is a 400. Pinned here:
 * the count bounds (0, 2, 3, 8, 9), the file types, the size cap, who may list, that GET returns `imageUrls` and `videoUrl`
 * (additive; `imageUrl` stays the first photo), and the money invariant: a refused listing charges nothing and stores no item.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

async function cheapestPlan(api: import('@playwright/test').APIRequestContext) {
  const body = await (await api.get('/api/lockers/plans')).json();
  const list = Array.isArray(body) ? body : body.plans;
  return [...list].sort((a: any, b: any) => Number(a.price) - Number(b.price))[0] as { id: string; price: string };
}

const fields = (planId: string, title = 'Listing media spec item') => ({
  data: JSON.stringify({ title, category: 'Tech', condition: 'GOOD', price: 120, description: 'Created by listing-media.spec.ts.', subscriptionPlanId: planId }),
});

const rentals = (userId: string) => db().walletTransaction.count({ where: { userId, type: 'SLOT_RENTAL' } });

test('fewer than 3 photos is refused with a message that says so, and nothing is charged or stored', async ({ api, seller, world }) => {
  const plan = await cheapestPlan(api);
  await world.fund(seller, Number(plan.price));
  const before = await world.balance(seller);

  for (const count of [0, 2]) {
    const res = await api.post('/api/items', { headers: seller.headers, multipart: withPhotos(fields(plan.id), { photos: count }) });
    expect(res.status(), `${count} photos`).toBe(400);
    expect((await res.json()).message).toBe(`Add at least 3 photos of the item (${count} added)`);
  }
  // The old single-photo shape is refused too: one `image` is one photo.
  const single = await api.post('/api/items', {
    headers: seller.headers,
    multipart: { ...fields(plan.id), image: listingPhotos(1)[0] },
  });
  expect(single.status()).toBe(400);

  expect(await world.balance(seller), 'no charge for a refused listing').toBe(before);
  expect(await rentals(seller.id)).toBe(0);
  expect(await db().item.count({ where: { sellerId: seller.id } }), 'no item row').toBe(0);
});

test('3 photos list the item: imageUrls in order, imageUrl is the first, each is served back; GET returns them', async ({ api, seller, world }) => {
  const plan = await cheapestPlan(api);
  await world.fund(seller, Number(plan.price));
  const photos = listingPhotos(3);
  const res = await api.post('/api/items', { headers: seller.headers, multipart: withPhotos(fields(plan.id), { photos }) });
  expect(res.status(), await res.text()).toBe(201);
  const { item } = await res.json();

  expect(item.imageUrls).toHaveLength(3);
  expect(item.imageUrl).toBe(item.imageUrls[0]);
  expect(item.videoUrl).toBeNull();
  for (const [i, url] of (item.imageUrls as string[]).entries()) {
    expect(url).toMatch(/^\/media\/items\/[0-9a-f]{24}\.png$/);
    const got = await api.get(url);
    expect(got.status()).toBe(200);
    expect(Buffer.compare(await got.body(), photos[i].buffer), `photo ${i + 1} kept its bytes and its order`).toBe(0);
  }
  // The DB row and the public item read agree (additive fields on GET /api/items/:id).
  const row = await db().item.findUniqueOrThrow({ where: { id: item.id } });
  expect(row.imageUrls).toEqual(item.imageUrls);
  const read = (await (await api.get(`/api/items/${item.id}`)).json()).item;
  expect(read.imageUrls).toEqual(item.imageUrls);
  expect(read).toHaveProperty('videoUrl', null);
  expect(await rentals(seller.id), 'charged once').toBe(1);
});

test('8 photos and a video are accepted; the video is served as video', async ({ api, seller, world }) => {
  const plan = await cheapestPlan(api);
  await world.fund(seller, Number(plan.price));
  const video = fakeVideo('video/mp4');
  const res = await api.post('/api/items', { headers: seller.headers, multipart: withPhotos(fields(plan.id), { photos: 8, video }) });
  expect(res.status(), await res.text()).toBe(201);
  const { item } = await res.json();
  expect(item.imageUrls).toHaveLength(8);
  expect(item.videoUrl).toMatch(/^\/media\/items\/[0-9a-f]{24}\.mp4$/);
  const got = await api.get(item.videoUrl);
  expect(got.status()).toBe(200);
  expect(got.headers()['content-type']).toMatch(/^video\/mp4/);
  expect(Buffer.compare(await got.body(), video.buffer)).toBe(0);
});

test('9 photos, a non-photo in the photos, a wrong video type and an oversized photo are refused; nothing charged', async ({ api, seller, world }) => {
  const plan = await cheapestPlan(api);
  await world.fund(seller, Number(plan.price));
  const before = await world.balance(seller);
  const post = (opts: { photos?: number | UploadFile[]; video?: UploadFile }) =>
    api.post('/api/items', { headers: seller.headers, multipart: withPhotos(fields(plan.id), opts) });

  expect((await post({ photos: 9 })).status(), '9 photos').toBe(400);

  const pdf: UploadFile = { name: 'notes.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') };
  const notPhoto = await post({ photos: [...listingPhotos(3), pdf] });
  expect(notPhoto.status()).toBe(400);
  expect((await notPhoto.json()).message).toBe('Listing photos must be jpg, png or webp');

  const wrongVideo = await post({ photos: 3, video: { ...listingPhotos(1)[0], name: 'clip.png' } });
  expect(wrongVideo.status()).toBe(400);
  expect((await wrongVideo.json()).message).toBe('A listing video must be mp4, webm or mov');

  const huge: UploadFile = { name: 'huge.jpg', mimeType: 'image/jpeg', buffer: Buffer.alloc(11 * 1024 * 1024, 1) };
  const big = await post({ photos: [...listingPhotos(2), huge] });
  expect(big.status()).toBe(400);
  expect((await big.json()).message).toMatch(/^A photo can be up to \d+ MB$/);

  expect(await world.balance(seller)).toBe(before);
  expect(await db().item.count({ where: { sellerId: seller.id } })).toBe(0);
});

test('only a signed-in seller can list, with or without photos', async ({ api, buyer }) => {
  const plan = await cheapestPlan(api);
  expect((await api.post('/api/items', { multipart: withPhotos(fields(plan.id)) })).status()).toBe(401);
  const asBuyer = await api.post('/api/items', { headers: buyer.headers, multipart: withPhotos(fields(plan.id)) });
  expect(asBuyer.status()).toBe(403);
});
