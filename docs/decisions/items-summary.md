# GET /api/items/summary (additive, Phase 5D, 2026-11-05)

**Why:** the rebuilt shop home (`design/references/pages/shop-home/`) shows real counts per category and per price band.
Without this it would need eight extra browse requests (`?category=…&limit=1`, `?maxPrice=…&limit=1`) on every load.

**What:** `GET /api/items/summary`, public, no auth:

```json
{ "total": 12, "categories": [{ "name": "Tech", "count": 5 }], "priceBuckets": [{ "max": 100, "count": 2 }, …] }
```

- Counts over `status = ACTIVE` only, the same rule as `GET /api/items` (browse).
- `categories`: every category that has at least one ACTIVE item, most first.
- `priceBuckets`: bands 100 / 300 / 500 / 1000 pesos by base price `lte`, the same as browse's `maxPrice`.
- Nothing private: no seller, no codes, no ids.

**Additive only:** a new route before `/:id` in `server/src/routes/items.ts` and `itemsSummary()` in `itemService.ts`; no
existing route, field or table changed; no migration.

**Tests:** `qa/tests/api-audit/items-summary.spec.ts` (3/3, local API): public and shaped, nothing private; each count
equals the browse `total` for the same filter and the categories add up to the total; a draft listing changes nothing, an
activated ₱250 Shoes listing moves the total, Shoes and the 300 / 500 / 1000 bands by one and not the 100 band.

**Live:** reaches the live API only through a deploy (Phase 6 rules).
