# Locker subscriptions: owned by the user, several each, reused or replaced (Phase 5E E2, 2026-11-08)

Owner, 2026-11-08: "if a seller wants to sell a new kind of item and already has a locker subscribed they can use that instead of
buying a new subscription. Add also a subscriptions page to check and manage subscriptions. Every User can have multiple Locker
Subscriptions" and "Can reuse and can Replace and overwrite the old listing if the seller wishes." Design notes:
docs/decisions/locker-stock-and-open-recording.md §5-8.

## How it was

The locker plan was paid per listing: `POST /api/items` picked a free slot, debited the plan (`SLOT_RENTAL`) and created the item
with `slotId`, `subscriptionPlanId`, `subscriptionEndsAt` in one transaction. A sold item kept its slot; the slot was freed when
the seller removed the listing or the hourly cron expired an unsold DRAFT/ACTIVE one. There was no way to keep a locker between
listings.

## What changed (additive)

**Schema** (migration `20261108120000_locker_subscriptions`, local DB first):
- New table `locker_subscriptions`: `id, userId, slotId, planId, startsAt, endsAt, status (ACTIVE|EXPIRED|ENDED), endedAt,
  activeSlotId (nullable, UNIQUE), createdAt, updatedAt`. `activeSlotId` equals `slotId` while ACTIVE and is NULL otherwise: MySQL
  has no partial unique index, so this column is what makes "one ACTIVE subscription per locker" a database guarantee.
- `items.lockerSubscriptionId` (nullable). Nothing renamed or removed; `subscriptionPlanId` and `subscriptionEndsAt` stay and keep
  meaning what they meant (the listing's plan and end date, now copied from its subscription).
- **Backfill** (in the migration): every item holding a slot gets a subscription (its seller, slot, plan, startsAt = the item's
  createdAt, endsAt = its subscriptionEndsAt, ACTIVE if not yet ended, else EXPIRED) and is linked to it.

**API** (`/api/subscriptions`, signed in):
- `GET /mine`: the caller's subscriptions, newest first, each with its slot, plan, days left and the listings in it.
- `POST / {planId}`: rent a locker with no listing yet: a free slot (EMPTY, no current item, no ACTIVE subscription), the plan
  debited from the wallet in the same transaction as the row (insufficient balance: 400, nothing created).
- `POST /:id/renew`: the subscription's plan charged again; `endsAt = max(endsAt, now) + durationDays`; an EXPIRED one comes back
  ACTIVE only if its locker is still free (409 otherwise). The listings in it follow the new end date. Owner only (403).
- `POST /:id/end`: ends early, no refund (owner decision pending: no refund is the safe default); refused (409) while the locker
  holds a listing that is DRAFT, ACTIVE or PENDING; a SOLD listing left in the record leaves the locker with it.
- `POST /api/items` accepts optional `lockerSubscriptionId` (reuse: no charge; the subscription's slot, plan and end date;
  refused 403 for someone else's, 409 when it is not ACTIVE or its locker already holds a listing) and `replaceItemId` (with
  `lockerSubscriptionId`: the old listing leaves the locker, its status kept if SOLD, otherwise REMOVED; refused 409 while it has
  a HELD or REFUND_REQUESTED order, i.e. while it is PENDING). `subscriptionPlanId` is required only without
  `lockerSubscriptionId`. A listing made the old way gets its own subscription in the same transaction as its charge.
- Admin: `GET /admin/all?userId&slotId&status`, `POST /admin/:id/extend {days 1..365}` (free), `POST /admin/:id/end`,
  `POST /admin/expire-overdue` (runs the expiry sweep now).

**Removing a listing keeps the old contract** (migration `20261108130000_locker_subscription_rented_with`, nullable
`rentedWithItemId`): a subscription rented in the same request as a listing (the old one-step flow, and every backfilled row)
remembers that listing, and `DELETE /api/items/:id` on it ends the subscription and frees the locker, exactly as removing a listing
always did (the API audit relies on it: item-creation.spec.ts documents it). A locker rented on its own (`POST /api/subscriptions`)
or reused for another listing (which clears the binding) stays the seller's when a listing in it is removed. Found by the full API
audit run: without it, every removed test listing left its locker rented and later specs got "No locker slots available".

**Expiry**: the hourly cron now also expires subscriptions past `endsAt` (EXPIRED, `activeSlotId` NULL; their DRAFT/ACTIVE
listings REMOVED and every listing's slot released, the slot EMPTY), with the same conditional claim as everything else.

## Concurrency

- Two listings reusing one subscription at once: `items.slotId` is unique, so the second insert fails (P2002) and answers 409; it
  is never retried onto another slot, and reuse debits nothing, so there is nothing to roll back. Tested.
- Renting: the subscription insert carries `activeSlotId`, so two rentals choosing the same free slot collide on the unique index
  and the loser retries the next slot, its debit rolled back with its transaction (the same pattern as item creation).

## Tests

`qa/tests/api-audit/subscriptions.spec.ts`: auth/validation; rent (charged once, durationDays, one ACTIVE per slot, not enough
money refused); reuse (no charge, slot and end date from the subscription, a second listing 409, someone else's 403); replace
(refused with an open order, then free, old listing out of the locker with its history); the race (201 + 409, nothing charged);
renew (charged once, extended, listings follow) and end (409 while listed, 403 for others, ENDED frees the locker, no money);
old-style listings get a subscription; expiry; admin list/extend/end.
