# Gate: pages/shop-listings

2026-11-10T08:00:30.345Z, at 14f8fe3 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/shop/app/(rebuilt)/listings/page.tsx
client/shop/components/shop-listings/edit-listing.tsx
client/shop/components/shop-listings/shop-listings.css
client/shop/components/shop-listings/shop-listings.tsx
client/shop/harness/pages/shop-listings.tsx
```

## PASS: 3 evidence

```
all captures present
```

## PASS: 4 tolerance

```
maxDiffPixelRatio 0.005
```

## PASS: 5 works

```
npx playwright test qa/tests/works/shop/pages-listings.works.spec.ts --project=works-shop --reporter=line (50 s)
Running 9 tests using 1 worker
[1/9] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:18:7 › listings › signed out shows the log-in gate
[2/9] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:24:7 › listings › a seller with nothing listed sees the empty state
[3/9] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:31:7 › listings › the list, tab counts and a draft's code are the API's
[4/9] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:46:7 › listings › Make live turns a DRAFT into ACTIVE
[5/9] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:56:7 › listings › Unlist asks first; then the item is REMOVED and its slot released
[6/9] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:74:7 › listings › a status tab filters through the URL
[7/9] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:86:7 › listings › E5.3: a stocked listing: restock, count short (a report), see the locker openings since
[8/9] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:141:7 › E8.4 edit listing › edit the title and price; add stock to a single unit
[9/9] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:171:5 › E11.4: a listing an admin did not approve shows the admin's reason
  9 passed (48.6s)
```

## PASS: 6 stable (3 runs)

```
baselines: 60 files in design/baselines/redesign/shop/pages-listings.visual.spec.ts
run 1: PASS in 47 s (30 passed (45.6s))
run 2: PASS in 47 s (30 passed (45.5s))
run 3: PASS in 47 s (30 passed (45.1s))
```

## PASS: 7 suite

```
shared batch run at 14f8fe31 (suite-shop-14f8fe31.json):
npx playwright test --project=visual-shop --update-snapshots=none --reporter=line --workers=3 --retries=1 (701 s)
Running 708 tests using 3 workers
  4 skipped
  704 passed (11.7m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (6 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (38 s)
├ ○ /lockers                              4.8 kB         180 kB
├ ○ /messages                            8.65 kB         184 kB
├ ○ /penalties                           4.58 kB         184 kB
├ ○ /profile                             4.57 kB         179 kB
├ ○ /refunds/new                         6.31 kB         180 kB
├ ○ /sell                                5.18 kB         186 kB
├ ○ /wallet                              1.81 kB         193 kB
├ ○ /wallet/cashout                        139 B         103 kB
└ ○ /wallet/top-up                         139 B         103 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.39 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
