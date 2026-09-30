/**
 * Dev/QA fixture dataset — Phase 0 §0.0b.
 *
 * `src/db/seed.ts` is the PRODUCTION seed: locker slots, subscription plans, platform
 * config, the admin account. It runs on every server boot and must stay minimal and
 * idempotent. This file is the opposite — it exists only to make a local database look
 * like a marketplace that has actually been used, so that:
 *
 *   - Phase 2's admin analytics pages render against real aggregate queries rather than
 *     the placeholder numbers the phase file explicitly forbids;
 *   - every metric in ADMIN-METRICS.md has something to report on (a refund in each of
 *     the three classification bands, a slot that went OUT_OF_SERVICE, an aging listing,
 *     all five subscription plans actually chosen by someone);
 *   - Phase 5's visual regression suite has a fixed dataset to diff against instead of
 *     live, fluctuating data.
 *
 * NEVER run this against production. It refuses to start when NODE_ENV=production or when
 * DATABASE_URL points at a non-local host.
 *
 * Determinism: every random choice comes from a seeded PRNG, so two runs produce
 * byte-identical rows. Dates are generated relative to SEED_ANCHOR_DATE (default: today
 * at UTC midnight) rather than `new Date()`, so Phase 5 can pin the anchor and get
 * stable date-bucketed charts.
 *
 *   npx ts-node prisma/seed-dev-fixtures.ts
 *   SEED_ANCHOR_DATE=2026-08-29 npx ts-node prisma/seed-dev-fixtures.ts
 */

import { PrismaClient, Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const prisma = new PrismaClient();

// ─────────────────────────────────────────────────────────────────────────────
// Guards — this must never touch a real database
// ─────────────────────────────────────────────────────────────────────────────

const LOCAL_DB_HOSTS = ['localhost', '127.0.0.1', 'host.docker.internal', 'mysql'];

function assertSafeTarget(): void {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('seed-dev-fixtures refuses to run with NODE_ENV=production');
  }

  const url = process.env.DATABASE_URL ?? '';
  const host = /@([^:/]+)/.exec(url)?.[1];

  if (!host) {
    throw new Error('Could not parse a host out of DATABASE_URL — refusing to seed blind');
  }
  if (!LOCAL_DB_HOSTS.includes(host)) {
    throw new Error(
      `seed-dev-fixtures refuses to run against host "${host}". ` +
        `CLAUDE.md §2: phases 0-5 develop against a local database only. ` +
        `Expected one of: ${LOCAL_DB_HOSTS.join(', ')}`,
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Deterministic RNG (mulberry32) — same seed, same dataset, every time
// ─────────────────────────────────────────────────────────────────────────────

function makeRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = makeRng(20260829);

const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rng() * xs.length)];
const intBetween = (lo: number, hi: number): number => lo + Math.floor(rng() * (hi - lo + 1));

// ─────────────────────────────────────────────────────────────────────────────
// Dates, anchored so the dataset is reproducible
// ─────────────────────────────────────────────────────────────────────────────

const ANCHOR = (() => {
  const raw = process.env.SEED_ANCHOR_DATE;
  const d = raw ? new Date(`${raw}T00:00:00.000Z`) : new Date();
  if (Number.isNaN(d.getTime())) {
    throw new Error(`SEED_ANCHOR_DATE is not a valid YYYY-MM-DD date: ${raw}`);
  }
  d.setUTCHours(0, 0, 0, 0);
  return d;
})();

const HOUR = 3600_000;
const DAY = 24 * HOUR;

/** `daysAgo(3, 14)` → 3 days before the anchor, at 14:00 UTC. */
function daysAgo(days: number, hour = 12, minute = 0): Date {
  return new Date(ANCHOR.getTime() - days * DAY + hour * HOUR + minute * 60_000);
}

const money = (n: number) => new Prisma.Decimal(n.toFixed(2));

// ─────────────────────────────────────────────────────────────────────────────
// Catalog vocabulary — matches what the shop UI actually offers
// (client/shop/lib/unithrift-mocks.ts), so filters have real data behind them.
// ─────────────────────────────────────────────────────────────────────────────

const CATEGORIES = ['Clothing', 'Accessories', 'Shoes', 'Tech'] as const;
const CONDITIONS = ['Like New', 'Good', 'Fair'] as const;

const TITLES: Record<(typeof CATEGORIES)[number], string[]> = {
  Clothing: [
    'Uniqlo Overshirt',
    'UCLM Intramurals Jersey',
    'Denim Jacket, Lightly Worn',
    'Oversized Knit Sweater',
    'Corduroy Trousers',
    'Vintage Band Tee',
    'Linen Button-Down',
  ],
  Accessories: [
    'Canvas Tote Bag',
    'Leather Watch Strap',
    'Woven Belt',
    'Card Holder Wallet',
    'Beaded Bracelet Set',
    'Wide-Brim Bucket Hat',
  ],
  Shoes: [
    'Chuck Taylor 70s, Size 9',
    'Running Trainers, Size 8',
    'Leather Loafers',
    'Skate Shoes, Barely Used',
    'Hiking Sandals',
  ],
  Tech: [
    'Mechanical Keyboard, 65%',
    'Wired Earbuds',
    'Scientific Calculator',
    'USB-C Hub',
    'Portable SSD 500GB',
    'Drawing Tablet',
    'Desk Lamp with Clamp',
  ],
};

const DESCRIPTIONS = [
  'Used for one semester, no damage. Meeting at the UCLM locker only.',
  'Bought new last year, barely used. Comes with the original box.',
  'Minor wear on the edges, otherwise solid. Photos are the actual item.',
  'Selling because I graduated. Everything works exactly as it should.',
  'Cleaned before listing. Ask me anything before you buy.',
  'Great condition for the price. No trades, locker pickup only.',
];

const FIRST_NAMES = ['Ana', 'Miguel', 'Jhoana', 'Karl', 'Rhea', 'Dane', 'Ivy', 'Paolo', 'Trisha', 'Nico'];
const LAST_INITIALS = ['C.', 'D.', 'L.', 'M.', 'R.', 'S.', 'T.', 'V.'];

const SLOT_IDS = ['S-01', 'S-02', 'S-03', 'S-04', 'S-05', 'S-06'] as const;

/** Pickup-code alphabet from Analyzation.md §9 — no 0/O/1/I confusion. */
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function makeCode(): string {
  let out = '';
  for (let i = 0; i < 6; i++) out += CODE_ALPHABET[Math.floor(rng() * CODE_ALPHABET.length)];
  return out;
}

// ─────────────────────────────────────────────────────────────────────────────
// Classification payloads — VERIFIED against python_server/app/models/schemas.py
// (VerificationResponse), not guessed.
//
// This resolves ADMIN-METRICS.md §5's second checklist item. The numeric score used for
// Analyzation.md §10's 85% / 60% thresholds is `confidence` (0-100) — NOT `overall_score`,
// which is what an earlier draft of these fixtures invented. Building the verification
// dashboard against the wrong key would have produced a page that worked perfectly on
// fixture data and showed nothing at all against the real service.
//
// If the Python response shape changes, fix it HERE rather than teaching the dashboard a
// second shape.
// ─────────────────────────────────────────────────────────────────────────────

function classification(score: number, decision: 'APPROVED' | 'PENDING' | 'REJECTED') {
  const pct = (f: number) => Number((score * f).toFixed(2));
  return {
    verified: decision === 'APPROVED',
    decision,
    message:
      decision === 'APPROVED'
        ? 'Returned item matches the placement capture.'
        : decision === 'PENDING'
          ? 'Similarity is inside the manual-review band.'
          : 'Returned item does not match the placement capture.',
    confidence: Number(score.toFixed(2)),
    attempt_number: 1,
    method_scores: {
      traditional_best: pct(0.98),
      traditional_aggregated: pct(0.86 + rng() * 0.2),
      sift_best_match: pct(0.9 + rng() * 0.12),
      sift_best_inlier: pct(0.82 + rng() * 0.2),
      sift_combined: pct(0.85 + rng() * 0.2),
      ssim_aggregated: pct(0.88 + rng() * 0.18),
      deep_learning_aggregated: pct(0.92 + rng() * 0.12),
      phash_best: pct(0.9 + rng() * 0.15),
    },
    ocr: { match: rng() > 0.7, details: null },
    quality_issues: [
      {
        image_index: 0,
        passed: true,
        blur_score: Number((110 + rng() * 80).toFixed(1)),
        brightness: Number((95 + rng() * 60).toFixed(1)),
        coverage_percent: Number((60 + rng() * 30).toFixed(1)),
        issues: [] as string[],
      },
    ],
    good_pair_count: intBetween(2, 6),
    all_traditional_scores: [pct(0.9), pct(0.86), pct(0.94)],
    sift_all_ratios: [pct(0.88), pct(0.91)],
  };
}

function failedQualityGate() {
  const issue = pick(['blur_below_threshold', 'brightness_below_threshold']);
  return {
    verified: false,
    decision: 'RETRY',
    message: 'Image quality too low to classify — ask for a retake.',
    // `confidence` is still the score field, but a quality-gate failure never reaches
    // scoring, so it is 0 rather than absent. Any metric bucketing by confidence must
    // therefore filter on decision !== 'RETRY' rather than treating 0 as a real score.
    confidence: 0,
    attempt_number: 1,
    method_scores: {
      traditional_best: 0,
      traditional_aggregated: 0,
      sift_best_match: 0,
      sift_best_inlier: 0,
      sift_combined: 0,
      ssim_aggregated: 0,
      deep_learning_aggregated: 0,
      phash_best: 0,
    },
    ocr: { match: false, details: null },
    quality_issues: [
      {
        image_index: 0,
        passed: false,
        blur_score: Number((20 + rng() * 30).toFixed(1)),
        brightness: Number((30 + rng() * 25).toFixed(1)),
        coverage_percent: Number((20 + rng() * 25).toFixed(1)),
        issues: [issue],
      },
    ],
    good_pair_count: 0,
    all_traditional_scores: [] as number[],
    sift_all_ratios: [] as number[],
  };
}

// ─────────────────────────────────────────────────────────────────────────────

async function wipeFixtures(): Promise<void> {
  // Order matters — children before parents. The production seed's rows (slots, plans,
  // platform config, admin user) are deliberately left alone.
  console.log('[fixtures] Clearing previous fixture data…');
  await prisma.review.deleteMany();
  await prisma.wishlist.deleteMany();
  await prisma.orderEvent.deleteMany();
  await prisma.refund.deleteMany();
  await prisma.cameraCapture.deleteMany();
  await prisma.order.deleteMany();
  await prisma.item.deleteMany();
  await prisma.lockerEvent.deleteMany();
  await prisma.cashoutRequest.deleteMany();
  await prisma.paymongoPayment.deleteMany();
  await prisma.walletTransaction.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.refreshToken.deleteMany({ where: { user: { email: { contains: '@demo.uclm' } } } });
  await prisma.user.deleteMany({ where: { email: { contains: '@demo.uclm' } } });
  // Reset slots to the state the production seed leaves them in.
  await prisma.lockerSlot.updateMany({ data: { status: 'EMPTY', lastEvent: null } });
}

async function main(): Promise<void> {
  assertSafeTarget();

  console.log(`[fixtures] Anchor date: ${ANCHOR.toISOString().slice(0, 10)}`);
  await wipeFixtures();

  // ── Users ──────────────────────────────────────────────────────────────────
  console.log('[fixtures] Creating users…');
  const passwordHash = await bcrypt.hash('Demo1234!', 12);

  const users: { id: string; role: 'BUYER' | 'SELLER'; name: string }[] = [];

  for (let i = 0; i < 18; i++) {
    const name = `${FIRST_NAMES[i % FIRST_NAMES.length]} ${pick(LAST_INITIALS)}`;
    // Mixed roles, weighted toward buyers, and a deliberate unverified minority so
    // ADMIN-METRICS.md §2.6's verification-split metric shows a real ratio.
    const role = i % 3 === 0 ? 'SELLER' : 'BUYER';
    const created = await prisma.user.create({
      data: {
        email: `student${String(i + 1).padStart(2, '0')}@demo.uclm.edu.ph`,
        passwordHash,
        fullName: name,
        role,
        isVerified: i % 5 !== 0,
        walletBalance: money(intBetween(0, 4000)),
        createdAt: daysAgo(intBetween(1, 120), intBetween(8, 20)),
      },
    });
    users.push({ id: created.id, role, name });
  }

  const sellers = users.filter((u) => u.role === 'SELLER');
  const buyers = users.filter((u) => u.role === 'BUYER');

  // ── Items ──────────────────────────────────────────────────────────────────
  console.log('[fixtures] Creating items…');
  const plans = await prisma.lockerSubscriptionPlan.findMany();

  type SeededItem = { id: string; sellerId: string; price: number; slotId: string | null; createdAt: Date };
  const activeItems: SeededItem[] = [];
  const soldableItems: SeededItem[] = [];

  // The fleet is deliberately NOT all-occupied. Four slots hold a listing, S-05 is free
  // and S-06 is out of service, so:
  //   - "fleet occupancy right now" reads 4/6 rather than a uniform 100%;
  //   - the seller flow has an actually-rentable slot to pick;
  //   - the admin locker grid renders three different states instead of one.
  // The two items beyond the four placed listings stay PENDING (paid for, awaiting a
  // free slot), which is a state the original 13-table summary never mentioned.
  for (let i = 0; i < SLOT_IDS.length; i++) {
    const category = CATEGORIES[i % CATEGORIES.length];
    const plan = plans[i % plans.length];
    // One deliberately aged listing so ADMIN-METRICS.md §2.4's aging-inventory list is
    // never empty on a fresh database.
    const ageDays = i === 2 ? 23 : intBetween(1, 11);
    const createdAt = daysAgo(ageDays, intBetween(9, 19));
    const price = intBetween(180, 2400);

    const placed = i < 4;

    const item = await prisma.item.create({
      data: {
        title: pick(TITLES[category]),
        category,
        condition: pick(CONDITIONS),
        price: money(price),
        description: pick(DESCRIPTIONS),
        sellerId: pick(sellers).id,
        status: placed ? 'ACTIVE' : 'PENDING',
        slotId: placed ? SLOT_IDS[i] : null,
        sellerCode: makeCode(),
        subscriptionPlanId: plan.id,
        subscriptionEndsAt: new Date(createdAt.getTime() + plan.durationDays * DAY),
        createdAt,
        updatedAt: createdAt,
      },
    });

    if (placed) {
      activeItems.push({ id: item.id, sellerId: item.sellerId, price, slotId: SLOT_IDS[i], createdAt });
      await prisma.lockerSlot.update({
        where: { slotId: SLOT_IDS[i] },
        data: { status: 'OCCUPIED', lastEvent: 'ITEM_PLACED', cameraIndex: i },
      });
    }
  }

  // S-05 free, S-06 out of service (see the OUT_OF_SERVICE locker event seeded below).
  await prisma.lockerSlot.update({ where: { slotId: 'S-05' }, data: { status: 'EMPTY', lastEvent: 'ITEM_COLLECTED', cameraIndex: 4 } });
  await prisma.lockerSlot.update({ where: { slotId: 'S-06' }, data: { status: 'OUT_OF_SERVICE', lastEvent: 'OUT_OF_SERVICE', cameraIndex: 5 } });

  // Historical items with no slot — these back the completed orders below, and give the
  // category/condition breakdown and time-to-sale metrics a real spread.
  for (let i = 0; i < 64; i++) {
    const category = pick(CATEGORIES);
    const plan = pick(plans);
    const createdAt = daysAgo(intBetween(4, 110), intBetween(8, 21));
    const price = intBetween(120, 3200);
    const status = i % 11 === 0 ? 'REMOVED' : 'SOLD';

    const item = await prisma.item.create({
      data: {
        title: pick(TITLES[category]),
        category,
        condition: pick(CONDITIONS),
        price: money(price),
        description: pick(DESCRIPTIONS),
        sellerId: pick(sellers).id,
        status,
        sellerCode: makeCode(),
        subscriptionPlanId: plan.id,
        subscriptionEndsAt: new Date(createdAt.getTime() + plan.durationDays * DAY),
        createdAt,
        updatedAt: createdAt,
      },
    });
    if (status === 'SOLD') {
      soldableItems.push({ id: item.id, sellerId: item.sellerId, price, slotId: null, createdAt });
    }
  }

  // ── Orders, order events, wallet ledger ────────────────────────────────────
  console.log('[fixtures] Creating orders and wallet transactions…');

  const feeRate = 0.1; // Analyzation.md §8: platform keeps 10% on a completed sale.
  const completedOrders: { id: string; buyerId: string; sellerId: string; amount: number; createdAt: Date }[] = [];

  // Drives the round-robin over refund classification bands below. The two extra PENDING
  // rows that resolve to APPROVED/DENIED are what make ADMIN-METRICS.md §2.3's
  // "admin override rate on the pending band" computable at all — a pending band where
  // nothing was ever resolved has no override rate.
  let refundSeq = 0;

  for (const item of soldableItems) {
    const buyer = pick(buyers);
    const createdAt = new Date(item.createdAt.getTime() + intBetween(2, 96) * HOUR);
    if (createdAt > ANCHOR) continue;

    // Status mix chosen so the funnel has a real cancellation rate and a real refund
    // rate rather than being 100% happy path (ADMIN-METRICS.md §2.2).
    const roll = rng();
    const status =
      roll < 0.62 ? 'COMPLETED' : roll < 0.72 ? 'CANCELLED' : roll < 0.95 ? 'REFUNDED' : 'HELD';

    const order = await prisma.order.create({
      data: {
        itemId: item.id,
        buyerId: buyer.id,
        sellerId: item.sellerId,
        amount: money(item.price),
        status,
        slotId: pick(SLOT_IDS),
        personalCode: makeCode(),
        holdEndsAt: new Date(createdAt.getTime() + DAY),
        createdAt,
        updatedAt: createdAt,
      },
    });

    await prisma.orderEvent.create({
      data: { orderId: order.id, event: 'ORDER_CREATED', actor: buyer.id, createdAt },
    });

    /*
     * The real order-creation path (orderService.ts createOrder()) tags this same
     * "buyer pays at order time" debit as PURCHASE, not HOLD — confirmed by reading it.
     * This fixture used to write HOLD instead, so /api/reports/daily's sales_count/
     * sales_total (which only ever counts PURCHASE rows) was always 0 against seeded
     * data despite real completed orders existing — found 2026-09-25 verifying the
     * admin Reports page against real data, not by reading the seed script first.
     */
    await prisma.walletTransaction.create({
      data: {
        userId: buyer.id,
        type: 'PURCHASE',
        amount: money(-item.price),
        referenceId: order.id,
        description: 'Payment held for order',
        createdAt,
      },
    });

    if (status === 'COMPLETED') {
      const releasedAt = new Date(createdAt.getTime() + DAY + intBetween(1, 40) * 60_000);
      const payout = item.price * (1 - feeRate);

      await prisma.orderEvent.create({
        data: { orderId: order.id, event: 'ORDER_COMPLETED', actor: 'SYSTEM', createdAt: releasedAt },
      });
      await prisma.walletTransaction.create({
        data: {
          userId: item.sellerId,
          type: 'SELLER_PAYOUT',
          amount: money(payout),
          referenceId: order.id,
          description: 'Payout after 24h hold (90% of sale)',
          createdAt: releasedAt,
        },
      });
      await prisma.walletTransaction.create({
        data: {
          userId: item.sellerId,
          type: 'COMMISSION',
          amount: money(-(item.price * feeRate)),
          referenceId: order.id,
          description: 'Platform commission (10%)',
          createdAt: releasedAt,
        },
      });
      completedOrders.push({ id: order.id, buyerId: buyer.id, sellerId: item.sellerId, amount: item.price, createdAt });
    }

    if (status === 'CANCELLED') {
      const cancelledAt = new Date(createdAt.getTime() + intBetween(1, 20) * HOUR);
      await prisma.orderEvent.create({
        data: { orderId: order.id, event: 'ORDER_CANCELLED', actor: buyer.id, createdAt: cancelledAt },
      });
      await prisma.walletTransaction.create({
        data: {
          userId: buyer.id,
          type: 'REFUND',
          amount: money(item.price),
          referenceId: order.id,
          description: 'Order cancelled — hold released',
          createdAt: cancelledAt,
        },
      });
    }

    if (status === 'REFUNDED') {
      // Cycle the three decision bands from Analyzation.md §10 round-robin rather than
      // rolling for them. ADMIN-METRICS.md §2.3's histogram and the admin-override-rate
      // metric are both meaningless if a band happens to come up empty, and on a small
      // fixture dataset random assignment does leave one empty often enough to matter.
      const [score, decision, refundStatus, policy] = (
        [
          [86 + rng() * 13, 'APPROVED', 'APPROVED', 'FULL'],
          [60 + rng() * 24, 'PENDING', 'REQUESTED', 'PARTIAL'],
          [60 + rng() * 24, 'PENDING', 'APPROVED', 'PARTIAL'],
          [30 + rng() * 29, 'REJECTED', 'DENIED', 'DENY'],
          [60 + rng() * 24, 'PENDING', 'DENIED', 'PARTIAL'],
        ] as const
      )[refundSeq++ % 5];

      const requestedAt = new Date(createdAt.getTime() + intBetween(2, 22) * HOUR);
      const hoursSincePurchase = (requestedAt.getTime() - createdAt.getTime()) / HOUR;
      // Refund policy engine, Analyzation.md §8.
      const buyerShare = policy === 'FULL' ? 0.95 : policy === 'PARTIAL' ? (hoursSincePurchase < 12 ? 0.9 : 0.75) : 0;

      await prisma.refund.create({
        data: {
          orderId: order.id,
          buyerId: buyer.id,
          sellerId: item.sellerId,
          amount: money(item.price),
          policy,
          buyerRefundAmount: money(item.price * buyerShare),
          sellerFeeAmount: money(item.price * (1 - buyerShare)),
          status: refundStatus,
          classificationResult: classification(score, decision),
          adminNotes: refundStatus === 'DENIED' ? 'Returned item does not match the placement capture.' : null,
          requestedAt,
          processedAt: refundStatus === 'REQUESTED' ? null : new Date(requestedAt.getTime() + intBetween(1, 30) * HOUR),
        },
      });

      await prisma.cameraCapture.create({
        data: {
          slotId: pick(SLOT_IDS),
          itemId: item.id,
          captureType: 'RETURN',
          imagePath: `fixtures/returns/${order.id}.jpg`,
          classificationResult: classification(score, decision),
          createdAt: requestedAt,
        },
      });
    }
  }

  // ── Camera captures on placement, including quality-gate failures ──────────
  console.log('[fixtures] Creating placement captures…');
  for (const item of activeItems) {
    // Roughly one in six placements fails the blur/brightness gate, which is what
    // ADMIN-METRICS.md §2.3's rejection-rate metric measures.
    const failed = rng() < 0.17;
    await prisma.cameraCapture.create({
      data: {
        slotId: item.slotId!,
        itemId: item.id,
        captureType: 'PLACEMENT',
        imagePath: `fixtures/placements/${item.id}.jpg`,
        classificationResult: failed ? failedQualityGate() : classification(88 + rng() * 11, 'APPROVED'),
        createdAt: item.createdAt,
      },
    });
  }

  // ── Locker events, including a real out-of-service window and hardware errors ──
  console.log('[fixtures] Creating locker events…');
  for (let d = 45; d >= 0; d--) {
    for (const slotId of SLOT_IDS) {
      if (rng() > 0.35) continue;
      const at = daysAgo(d, intBetween(7, 21), intBetween(0, 59));
      await prisma.lockerEvent.create({
        data: {
          slotId,
          eventType: pick(['UNLOCK_COMMAND', 'DOOR_OPENED', 'DOOR_CLOSED', 'LOCK_CONFIRMED', 'ITEM_PLACED', 'ITEM_COLLECTED']),
          source: pick(['ESP32', 'SYSTEM'] as const),
          metadata: { commandId: `fixture-${d}-${slotId}` },
          createdAt: at,
        },
      });
    }
  }

  // S-04 spends a real window out of service, so the downtime metric in
  // ADMIN-METRICS.md §2.1 has an actual interval to measure rather than zero.
  await prisma.lockerEvent.create({
    data: { slotId: 'S-04', eventType: 'OUT_OF_SERVICE', source: 'ADMIN', metadata: { reason: 'Solenoid not retracting reliably' }, createdAt: daysAgo(9, 10) },
  });
  await prisma.lockerEvent.create({
    data: { slotId: 'S-04', eventType: 'IN_SERVICE', source: 'ADMIN', metadata: { note: 'Relay module replaced' }, createdAt: daysAgo(7, 16) },
  });

  // LOCKER_ERROR rows — ADMIN-METRICS.md §2.1 flags that these may only be broadcast
  // live and never persisted. Seeding them here means the hardware-health metric has
  // data to build against; Phase 2 §2.1b confirms whether the WS handler really writes
  // them, and adds the persistence if it does not.
  // S-06's outage is deliberately still open (OUT_OF_SERVICE with no matching IN_SERVICE),
  // so the downtime metric has to handle an in-progress incident, not just closed ones.
  await prisma.lockerEvent.create({
    data: { slotId: 'S-06', eventType: 'OUT_OF_SERVICE', source: 'ADMIN', metadata: { reason: 'Reed switch reporting door open with door shut' }, createdAt: daysAgo(2, 11) },
  });

  for (const [slotId, days] of [['S-02', 12], ['S-04', 10], ['S-04', 8], ['S-06', 3]] as const) {
    await prisma.lockerEvent.create({
      data: {
        slotId,
        eventType: 'LOCKER_ERROR',
        source: 'ESP32',
        metadata: { error: 'actuator_timeout', deviceId: 'Kiosk-1' },
        createdAt: daysAgo(days, intBetween(9, 18)),
      },
    });
  }

  // ── Top-ups and PayMongo payments ──────────────────────────────────────────
  console.log('[fixtures] Creating top-ups and payments…');
  for (let i = 0; i < 60; i++) {
    const user = pick(users);
    const amount = pick([100, 200, 300, 500, 1000, 2000]);
    const createdAt = daysAgo(intBetween(0, 90), intBetween(7, 22), intBetween(0, 59));
    // A realistic minority of checkouts fail, so §2.5's payment success rate is not 100%.
    const status = rng() < 0.88 ? 'paid' : pick(['failed', 'expired']);

    await prisma.paymongoPayment.create({
      data: {
        userId: user.id,
        checkoutSessionId: `cs_fixture_${i}_${Math.floor(rng() * 1e9)}`,
        amount: money(amount),
        status,
        paymentMethod: rng() < 0.7 ? 'checkout' : 'qrph',
        createdAt,
        completedAt: status === 'paid' ? new Date(createdAt.getTime() + intBetween(1, 9) * 60_000) : null,
      },
    });

    if (status === 'paid') {
      await prisma.walletTransaction.create({
        data: { userId: user.id, type: 'TOP_UP', amount: money(amount), description: 'Wallet top-up via PayMongo', createdAt },
      });
    }
  }

  // ── Cashout requests (the CashoutRequest model Analyzation.md never documented) ──
  console.log('[fixtures] Creating cashout requests…');
  for (let i = 0; i < 9; i++) {
    const seller = pick(sellers);
    const requestedAt = daysAgo(intBetween(0, 40), intBetween(9, 20));
    const status = pick(['PENDING', 'PENDING', 'PROCESSING', 'PAID', 'PAID', 'DENIED'] as const);
    await prisma.cashoutRequest.create({
      data: {
        userId: seller.id,
        amount: money(intBetween(300, 5000)),
        method: pick(['GCASH', 'MAYA', 'BANK'] as const),
        accountNumber: `09${intBetween(100000000, 999999999)}`,
        accountName: seller.name,
        status,
        adminNotes: status === 'DENIED' ? 'Account name does not match the registered user.' : null,
        requestedAt,
        processedAt: status === 'PENDING' ? null : new Date(requestedAt.getTime() + intBetween(2, 60) * HOUR),
      },
    });
  }

  // ── Reviews and wishlists ──────────────────────────────────────────────────
  console.log('[fixtures] Creating reviews and wishlists…');
  for (const order of completedOrders) {
    if (rng() > 0.55) continue;
    await prisma.review.create({
      data: {
        orderId: order.id,
        reviewerId: order.buyerId,
        sellerId: order.sellerId,
        rating: pick([5, 5, 5, 4, 4, 3, 2]),
        comment: pick([
          'Item was exactly as described. Smooth locker pickup.',
          'Fast handover, thanks!',
          'Condition was a bit worse than the photos but still usable.',
          'Great seller, would buy again.',
          null,
        ]),
        createdAt: new Date(order.createdAt.getTime() + intBetween(1, 6) * DAY),
      },
    });
  }

  for (const item of activeItems) {
    for (const buyer of buyers.slice(0, intBetween(0, 5))) {
      await prisma.wishlist.create({
        data: { userId: buyer.id, itemId: item.id, createdAt: daysAgo(intBetween(0, 10), intBetween(8, 22)) },
      }).catch(() => undefined); // unique(userId,itemId) — a duplicate pick is fine to skip
    }
  }

  // ── Audit log — the feed /admin/audit renders ──────────────────────────────
  console.log('[fixtures] Creating audit log…');
  const auditActions: [('ORDER' | 'ADMIN' | 'LOCKER' | 'IOT' | 'AUTH'), string, string][] = [
    ['ORDER', 'Order', 'ORDER_COMPLETED'],
    ['ORDER', 'Order', 'ORDER_CANCELLED'],
    ['ADMIN', 'User', 'USER_VERIFIED'],
    ['ADMIN', 'Refund', 'REFUND_APPROVED'],
    ['ADMIN', 'Refund', 'REFUND_DENIED'],
    ['ADMIN', 'CashoutRequest', 'CASHOUT_PAID'],
    ['LOCKER', 'LockerSlot', 'ADMIN_UNLOCK'],
    ['LOCKER', 'LockerSlot', 'OUT_OF_SERVICE'],
    ['IOT', 'Device', 'ESP_CONNECTED'],
    ['IOT', 'Device', 'ESP_DISCONNECTED'],
    ['AUTH', 'User', 'LOGIN_SUCCESS'],
    ['AUTH', 'User', 'LOGIN_FAILED'],
  ];
  for (let i = 0; i < 120; i++) {
    const [type, entity, action] = pick(auditActions);
    await prisma.auditLog.create({
      data: {
        type,
        actor: type === 'IOT' ? 'Kiosk-1' : type === 'ADMIN' ? 'admin@unithrift.edu.ph' : pick(users).id,
        entity,
        action,
        metadata: { fixture: true },
        createdAt: daysAgo(intBetween(0, 30), intBetween(6, 23), intBetween(0, 59)),
      },
    });
  }

  // ── Summary ────────────────────────────────────────────────────────────────
  const counts = {
    users: await prisma.user.count(),
    items: await prisma.item.count(),
    orders: await prisma.order.count(),
    refunds: await prisma.refund.count(),
    cameraCaptures: await prisma.cameraCapture.count(),
    lockerEvents: await prisma.lockerEvent.count(),
    walletTransactions: await prisma.walletTransaction.count(),
    paymongoPayments: await prisma.paymongoPayment.count(),
    cashoutRequests: await prisma.cashoutRequest.count(),
    reviews: await prisma.review.count(),
    wishlists: await prisma.wishlist.count(),
    auditLogs: await prisma.auditLog.count(),
  };
  console.log('[fixtures] Done:', counts);
}

main()
  .catch((e: unknown) => {
    console.error('[fixtures] FAILED:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
