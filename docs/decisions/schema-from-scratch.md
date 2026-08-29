# Decision: the self-hosted database is created from scratch, on a real migration baseline

**Date:** 2026-08-29
**Phase:** 2 (taken at the start, because it changes what Phase 6 has to do)
**Status:** Decided by the project owner, confirmed explicitly.

## Context

The Phase 0 audit found the entire production backend gone: the Aiven MySQL hostname and
the Supabase Storage project both return NXDOMAIN, and the Render Python CV service returns
`x-render-routing: no-server`. The API service cannot start, because it retries a database
that no longer exists.

That was reported as an open question — deliberate teardown, or accident?

**The owner has confirmed the teardown was deliberate**, and directed that the new
self-hosted database be created from scratch rather than restored or migrated.

## Decision

**Phase 6 provisions a brand-new, empty database and creates the schema from scratch.**
There is no data migration, no `mysqldump` import, and no image backfill.

And, because the schema is being created fresh anyway, **this is the moment to give it a
real migration history** instead of carrying forward the mechanism it had.

### What changed here

1. **`prisma/migrations/00000000000000_init/` now exists** — a single baseline migration
   generated with `prisma migrate diff --from-empty`, capturing all 17 models exactly as
   `schema.prisma` currently defines them. **No model was changed** (`CLAUDE.md` §2 rules
   schema changes out of scope for this redesign; this is provisioning, not remodelling).

2. **`server/src/startup.ts` now runs `prisma migrate deploy`**, not
   `prisma db push --accept-data-loss`.

### Why the second change matters more than the first

The old startup ran `db push --accept-data-loss` on **every single boot**. `db push`
reconciles the database to whatever `schema.prisma` currently says, with no migration
history; `--accept-data-loss` suppresses the prompt that would otherwise stop a destructive
reconciliation.

So any drift — a renamed column, a removed field, a branch deployed out of order — would
silently drop the corresponding production data on the next restart, with nothing to audit
and nothing to roll back to. The Phase 0 audit called this the largest standing
data-integrity risk in the system, and recommended exactly this fix.

`migrate deploy` applies only the versioned migrations in `prisma/migrations/`, never
invents a change, and **refuses to run against a database that has drifted** rather than
"fixing" it. It is idempotent, so it stays safe on every boot.

This was previously blocked by having no migration history to deploy. Creating the schema
from scratch removes that obstacle — there is no legacy database whose state has to be
reconciled with a baseline, so the baseline simply *is* the schema.

## Verified, not assumed

The full provisioning path was run end to end against a genuinely empty database:

```
DROP DATABASE / CREATE DATABASE      →  0 tables
npx prisma migrate deploy            →  17 tables, 1 migration recorded
npm run db:seed                      →  6 slots, 5 plans, platform config, admin
npm run db:seed:fixtures             →  21 users, 70 items, 58 orders, 17 refunds, …
```

`npm run db:reset:dev` does all of it in one command and is what a fresh machine should run.

## Consequences for the phase plans

| Phase file | What changes |
|---|---|
| `PHASE-6` §6.2 | The `mysqldump` export/import step is **removed** — there is nothing to export. Replaced by "provision empty, `migrate deploy`, seed". |
| `PHASE-6` §6.2 | The image-migration step is **removed** — the Supabase bucket the images lived in is gone. Uploads start empty on the new host. |
| `PHASE-6` §6.6 | Backups become **more** important, not less: this is now the only copy of the data from day one. The backup job is unchanged, but the restore test is no longer optional. |
| `00-START-HERE.md` | The "back up the Aiven database before Phase 6" pre-flight item is moot. |
| `PHASE-0` §0.4 | The `/tmp/uploads` ghost-image audit was already moot; now permanently so. |
| `CLAUDE.md` §2 | The "phases 0–5 never touch production" rule is now trivially satisfied — there is no production database to touch. The local database remains the development target regardless. |

## What this does NOT license

Creating the schema from scratch is **not** an invitation to redesign the data model.
`CLAUDE.md` §2 still stands: this is a front-end and infrastructure project, and the 17
models are carried across unchanged.

Three schema additions are already scoped and pre-approved by their own phase files, and
will land as their own migrations when those phases run — not folded into the baseline:

- **`LOCKER_ERROR` persistence** (`ADMIN-METRICS.md` §2.1). Needs no new table — it writes
  to the existing `locker_events` — but nothing currently emits or stores it.
- **A kiosk device registry** (`PHASE-4` §4.4), so a second kiosk's ESP32 does not collide
  on the hardcoded `Kiosk-1` identity.
- **`kiosk_ad_slides`** (`PHASE-4` §4.2), making the attract-loop content admin-configurable.

Each is a new migration on top of the baseline, which is precisely what the baseline exists
to make possible.
