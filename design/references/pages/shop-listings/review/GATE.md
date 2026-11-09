# Gate: pages/shop-listings

2026-11-09T22:40:54.437Z, at e414767 + uncommitted changes. Verdict: **PASS**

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
npx playwright test qa/tests/works/shop/pages-listings.works.spec.ts --project=works-shop --reporter=line (28 s)
Running 8 tests using 1 worker
[1/8] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:17:7 › listings › signed out shows the log-in gate
[2/8] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:23:7 › listings › a seller with nothing listed sees the empty state
[3/8] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:30:7 › listings › the list, tab counts and a draft's code are the API's
[4/8] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:45:7 › listings › Make live turns a DRAFT into ACTIVE
[5/8] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:55:7 › listings › Unlist asks first; then the item is REMOVED and its slot released
[6/8] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:73:7 › listings › a status tab filters through the URL
[7/8] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:85:7 › listings › E5.3: a stocked listing: restock, count short (a report), see the locker openings since
[8/8] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:140:7 › E8.4 edit listing › edit the title and price; add stock to a single unit
  8 passed (26.2s)
```

## PASS: 6 stable (3 runs)

```
baselines: 54 files in design/baselines/redesign/shop/pages-listings.visual.spec.ts
run 1: PASS in 47 s (27 passed (45.3s))
run 2: PASS in 48 s (27 passed (46.2s))
run 3: PASS in 43 s (27 passed (41.3s))
```

## PASS: 7 suite

```
shared batch run at e4147676 (suite-shop-e4147676.json):
npx playwright test --project=visual-shop --update-snapshots=none --reporter=line --workers=3 --retries=1 (816 s)
         |              ^
      55 |   await accountLoaded(page); // the marker reads "loading" before sign-in too (_redesign.ts)
      56 |   await page.locator(`[data-penalties-ready="${state}"]`).waitFor({ timeout: 30_000 });
      57 | }
        at open (D:\Projects-Shem\Thesis\2026\ArchieShoppe\qa\tests\visual\redesign\shop\pages-penalties.visual.spec.ts:54:14)
        at D:\Projects-Shem\Thesis\2026\ArchieShoppe\qa\tests\visual\redesign\shop\pages-penalties.visual.spec.ts:75:11
    attachment #1: screenshot (image/png) ──────────────────────────────────────────────────────────
    design\screenshots\test-runs\pages-penalties.visual-penalties-hold-asked-rd-shop-1440\test-failed-1.png
    ────────────────────────────────────────────────────────────────────────────────────────────────
    Error Context: design\screenshots\test-runs\pages-penalties.visual-penalties-hold-asked-rd-shop-1440\error-context.md
  2 flaky
    [rd-shop-390] › qa\tests\visual\redesign\shop\pages-profile.visual.spec.ts:28:7 › profile buyer @pages/shop-profile 
    [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-penalties.visual.spec.ts:72:7 › penalties hold-asked @pages/shop-penalties 
  4 skipped
  681 passed (13.6m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (8 s)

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
├ ○ /sell                                5.18 kB         185 kB
├ ○ /wallet                              1.81 kB         192 kB
├ ○ /wallet/cashout                        139 B         103 kB
└ ○ /wallet/top-up                         139 B         103 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.38 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
