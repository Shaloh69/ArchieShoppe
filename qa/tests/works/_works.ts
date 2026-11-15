import { createRequire } from 'node:module';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { test as base, expect, type APIRequestContext, type Page } from '@playwright/test';
import { withPhotos } from '../_listing-media';

/**
 * Phase 5D §5D.1: the "works" half of the gate (CLAUDE.md §1.2, owner 2026-10-30: "Do tests
 * making sure everything works as intended, not just designing but seeing if it actually
 * works"). Every item's works spec is qa/tests/works/<app>/<kind>-<item>.works.spec.ts, run by
 * the works-<app> project against the real local API and DB, and asserts the real outcome
 * (the row, the balance, the next screen), not that a button rendered.
 *
 * Fixtures, all throwaway and all cleaned up whatever the test's outcome:
 *   api            an API request context (baseURL = the local API)
 *   buyer, seller  a fresh account each, registered through POST /api/auth/register
 *   world          builders for state: fund(), listItem(), buy(), requestRefund(), asAdmin()
 *
 * Cleanup: everything a test created belongs to its throwaway accounts, so teardown deletes
 * those accounts and every row hanging off them (orders, refunds, items, wallet rows...)
 * straight from the LOCAL dev DB, through the server's own Prisma client. It refuses to run
 * against any database that is not on localhost (CLAUDE.md §2: never production). The API
 * has no delete-user route and none is added for tests: test-only backend would be a
 * production attack surface.
 */

export const API_URL = process.env.API_URL ?? 'http://localhost:3001';
const ADMIN = {
  email: process.env.ADMIN_EMAIL ?? 'admin@unithrift.edu.ph',
  password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!',
};
const PASSWORD = 'Demo1234!';

export interface Account {
  id: string;
  email: string;
  password: string;
  role: 'BUYER' | 'SELLER';
  headers: Record<string, string>;
}

// ── local DB access, for cleanup only ─────────────────────────────────────────

function localDatabaseUrl(): string {
  const env = process.env.DATABASE_URL ?? /^DATABASE_URL="?([^"\n]+)"?/m.exec(readFileSync(resolve(__dirname, '../../../server/.env'), 'utf8'))?.[1];
  if (!env) throw new Error('no DATABASE_URL in the environment or server/.env');
  const { hostname: host, port } = new URL(env);
  // The one non-loopback database allowed: the DEV MySQL on the server PC (owner 2026-11-09,
  // docs/decisions/dev-servers-on-server.md), container unithrift-mysql-dev on 31014. The live
  // database there is 31005 and published on the server's loopback only, so it never matches.
  const devServerDb = ['100.122.239.125', 'desktop-gklhcri'].includes(host) && port === '31014';
  if (!['localhost', '127.0.0.1'].includes(host) && !devServerDb) {
    throw new Error(`works cleanup refuses a non-local database (${host}): CLAUDE.md §2`);
  }
  return env;
}

let prisma: any;
/** The local dev DB through the server's Prisma client: for cleanup and for asserting rows a test expects. */
export function db() {
  if (!prisma) {
    const requireFromServer = createRequire(resolve(__dirname, '../../../server/package.json'));
    const { PrismaClient } = requireFromServer('@prisma/client');
    prisma = new PrismaClient({ datasources: { db: { url: localDatabaseUrl() } } });
  }
  return prisma;
}

/** Deletes the given throwaway users and everything hanging off them, in FK order, in one transaction. */
export async function purgeUsers(ids: string[]) {
  if (!ids.length) return;
  const p = db();
  const users = await p.user.findMany({ where: { id: { in: ids } }, select: { id: true, email: true, role: true } });
  for (const u of users) {
    // A throwaway an admin "deleted" in a test (E8.3) carries the erased address deleted-<its id>@deleted.invalid.
    const erased = u.email === `deleted-${u.id}@deleted.invalid`;
    if (u.role === 'ADMIN' || !(/^works-/.test(u.email) || erased)) throw new Error(`refusing to purge ${u.email}: not a works throwaway`);
  }
  // Student-ID photos (E11.5) are files in the API's private folder; their rows cascade with the user, the files would not. On the
  // server PC the API runs from this same checkout (dev default server/private-media), so they are removed here; elsewhere not seen.
  const privateDir = resolve(__dirname, '../../../server/private-media');
  for (const v of await p.verificationRequest.findMany({ where: { userId: { in: ids } }, select: { photoPath: true } })) {
    const file = resolve(privateDir, v.photoPath);
    if (file.startsWith(privateDir) && existsSync(file)) rmSync(file, { force: true });
  }
  const items = await p.item.findMany({ where: { sellerId: { in: ids } }, select: { id: true, slotId: true } });
  const itemIds = items.map((i: any) => i.id);
  const orders = await p.order.findMany({
    where: { OR: [{ buyerId: { in: ids } }, { sellerId: { in: ids } }, { itemId: { in: itemIds } }] },
    select: { id: true },
  });
  const orderIds = orders.map((o: any) => o.id);
  const slotIds = items.map((i: any) => i.slotId).filter(Boolean);

  await p.$transaction([
    p.review.deleteMany({ where: { OR: [{ orderId: { in: orderIds } }, { reviewerId: { in: ids } }, { sellerId: { in: ids } }] } }),
    p.refund.deleteMany({ where: { OR: [{ orderId: { in: orderIds } }, { buyerId: { in: ids } }, { sellerId: { in: ids } }] } }),
    p.order.deleteMany({ where: { id: { in: orderIds } } }),
    p.cameraCapture.deleteMany({ where: { itemId: { in: itemIds } } }),
    p.wishlist.deleteMany({ where: { OR: [{ userId: { in: ids } }, { itemId: { in: itemIds } }] } }),
    p.item.deleteMany({ where: { id: { in: itemIds } } }),
    // A slot a purged item stood in is empty again (local DB; the kiosk flows set these).
    p.lockerSlot.updateMany({ where: { slotId: { in: slotIds }, status: { in: ['OCCUPIED', 'LOCKED', 'UNLOCKED'] } }, data: { status: 'EMPTY' } }),
    p.walletTransaction.deleteMany({ where: { userId: { in: ids } } }),
    p.cashoutRequest.deleteMany({ where: { userId: { in: ids } } }),
    p.paymongoPayment.deleteMany({ where: { userId: { in: ids } } }),
    p.refreshToken.deleteMany({ where: { userId: { in: ids } } }),
    p.auditLog.deleteMany({ where: { OR: [{ actor: { in: ids } }, { entity: { in: [...ids, ...itemIds, ...orderIds] } }] } }),
    p.user.deleteMany({ where: { id: { in: ids } } }),
  ]);
}

// ── API builders ──────────────────────────────────────────────────────────────

async function json(res: Awaited<ReturnType<APIRequestContext['get']>>, what: string, status?: number) {
  const body = await res.json().catch(() => ({}));
  if (status !== undefined) expect(res.status(), `${what}: ${JSON.stringify(body).slice(0, 300)}`).toBe(status);
  return body;
}

export async function register(api: APIRequestContext, role: 'BUYER' | 'SELLER', created: string[]): Promise<Account> {
  const email = `works-${role.toLowerCase()}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@demo.uclm.edu.ph`;
  const reg = await json(
    await api.post('/api/auth/register', { data: { email, password: PASSWORD, fullName: `Works ${role === 'BUYER' ? 'Buyer' : 'Seller'}`, role } }),
    `register ${role}`,
    201,
  );
  created.push(reg.user.id);
  // 2026-11-15: buying, listing and renting need an approved student ID; test accounts start approved (dev DB only). A spec that
  // tests the unverified path sets isVerified back to false itself.
  await db().user.update({ where: { id: reg.user.id }, data: { isVerified: true } });
  const login = await json(await api.post('/api/auth/login', { data: { email, password: PASSWORD } }), `login ${email}`, 200);
  return { id: reg.user.id, email, password: PASSWORD, role, headers: { Authorization: `Bearer ${login.accessToken}` } };
}

export function makeWorld(api: APIRequestContext) {
  let adminHeaders: Record<string, string> | undefined;
  const asAdmin = async () => {
    if (!adminHeaders) {
      const body = await json(await api.post('/api/auth/login', { data: ADMIN }), 'admin login', 200);
      adminHeaders = { Authorization: `Bearer ${body.accessToken}` };
    }
    return adminHeaders;
  };

  return {
    asAdmin,

    async balance(who: Account): Promise<number> {
      return Number((await json(await api.get('/api/wallet/balance', { headers: who.headers }), 'balance', 200)).balance);
    },

    /** The real money path: a GCash top-up request approved by an admin (docs/decisions/manual-money-only.md). */
    async fund(who: Account, pesos: number) {
      const created = await json(await api.post('/api/wallet/top-up', { headers: who.headers, data: { amount: Math.ceil(pesos) * 100 } }), 'top-up request', 201);
      await json(
        await api.post(`/api/wallet/admin/top-ups/${created.id}/approve`, { headers: await asAdmin(), data: { adminNotes: 'works fixture funding' } }),
        'approve top-up',
        200,
      );
    },

    /** A listing on the cheapest plan, funded, and activated by an admin unless `draft`. Needs a free locker slot. */
    async listItem(
      seller: Account,
      opts: { title?: string; price?: number; draft?: boolean; category?: string; condition?: string; image?: { name: string; mimeType: string; buffer: Buffer } } = {},
    ) {
      const plans = await json(await api.get('/api/lockers/plans'), 'plans', 200);
      const list = Array.isArray(plans) ? plans : plans.plans;
      const plan = [...list].sort((a: any, b: any) => Number(a.price) - Number(b.price))[0];
      await this.fund(seller, Number(plan.price));
      const created = await json(
        await api.post('/api/items', {
          headers: seller.headers,
          multipart: withPhotos({
            data: JSON.stringify({
              title: opts.title ?? 'Works fixture item',
              description: 'Created by a Phase 5D works spec; deleted at teardown.',
              price: opts.price ?? 150,
              category: opts.category ?? 'Tech',
              condition: opts.condition ?? 'GOOD',
              subscriptionPlanId: plan.id,
            }),
            ...(opts.image ? { image: opts.image } : {}),
          }),
        }),
        'create item (needs a free locker slot)',
        201,
      );
      const item = created.item;
      if (!opts.draft) {
        await json(await api.patch(`/api/items/${item.id}/activate`, { headers: await asAdmin() }), 'activate item', 200);
      }
      return item as { id: string; slotId: string; sellerCode: string; price: string; imageUrl: string | null };
    },

    async buy(buyer: Account, itemId: string) {
      const body = await json(await api.post('/api/orders', { headers: buyer.headers, data: { itemId } }), 'buy', 201);
      return body.order as { id: string; amount: string; status: string };
    },

    async requestRefund(buyer: Account, orderId: string, reason = 'Works fixture refund') {
      const body = await json(await api.post('/api/refunds', { headers: buyer.headers, data: { orderId, reason } }), 'refund request', 201);
      return body.refund as { id: string; status: string };
    },
  };
}

export type World = ReturnType<typeof makeWorld>;

/** Logs a throwaway account into an app through its real login form. */
export async function loginUI(page: Page, who: { email: string; password: string }) {
  await page.goto('/auth/login', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('input[type="email"], input[name="email"]').first().fill(who.email);
  await page.locator('input[type="password"]').first().fill(who.password);
  await page.locator('button[type="submit"]').first().click();
  await page.waitForURL((u) => !u.pathname.startsWith('/auth/login'), { timeout: 30_000 });
}

/** Asserts keyboard focus visits these elements in this order (CLAUDE.md §1.2 "keyboard focus order works"). */
export async function expectFocusOrder(page: Page, names: (string | RegExp)[]) {
  const seen: string[] = [];
  for (let i = 0; i < names.length * 6 && seen.length < names.length; i++) {
    await page.keyboard.press('Tab');
    const label = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      return el ? (el.getAttribute('aria-label') || el.innerText || (el as HTMLInputElement).placeholder || el.id || '').trim() : '';
    });
    const want = names[seen.length];
    if (typeof want === 'string' ? label === want : want.test(label)) seen.push(label);
  }
  expect(seen.length, `focus order reached ${seen.length}/${names.length}: ${seen.join(' -> ')}`).toBe(names.length);
}

export const test = base.extend<{ api: APIRequestContext; created: string[]; buyer: Account; seller: Account; world: World }>({
  api: async ({ playwright }, use) => {
    const api = await playwright.request.newContext({ baseURL: API_URL });
    await use(api);
    await api.dispose();
  },
  // Every throwaway account id; purged after the test whatever happened in it.
  created: async ({}, use) => {
    const ids: string[] = [];
    await use(ids);
    await purgeUsers(ids);
  },
  buyer: async ({ api, created }, use) => use(await register(api, 'BUYER', created)),
  seller: async ({ api, created }, use) => use(await register(api, 'SELLER', created)),
  world: async ({ api }, use) => use(makeWorld(api)),
});

export { expect };

/**
 * ONE template across apps (CLAUDE.md §1 rule 2a, owner 2026-11-08): admin imports the shop's theme layers for its NEW pages
 * (client/admin/styles/globals.css, e56cf6b), so each layer must be defined there with exactly the shop's values. Replaces the
 * 2026-11-04 checks "admin does not define it" (admin then kept its own look). Admin's existing pages use none of these names;
 * the admin visual suite guards their pixels.
 */
export async function expectSameTemplateLayer(page: Page, vars: string[], shopUrl = process.env.SHOP_URL ?? 'http://localhost:3000', adminUrl = process.env.ADMIN_URL ?? 'http://localhost:3002') {
  const read = async (url: string) => {
    await page.goto(`${url}/harness`, { waitUntil: 'load', timeout: 60_000 });
    return page.evaluate((names) => names.map((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim()), vars);
  };
  const shop = await read(shopUrl);
  expect(shop.every(Boolean), `the shop defines ${vars.join(', ')}: ${shop.join(' | ')}`).toBe(true);
  expect(await read(adminUrl), `admin carries the same ${vars.join(', ')} as the shop`).toEqual(shop);
}
