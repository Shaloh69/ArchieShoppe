# Gate: pages/shop-listings

2026-11-12T12:19:01.339Z, at 55776c0e. Verdict: **PASS**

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
npx playwright test qa/tests/works/shop/pages-listings.works.spec.ts --project=works-shop --reporter=line (44 s)
Running 10 tests using 1 worker
[1/10] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:19:7 › listings › signed out shows the log-in gate
[2/10] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:25:7 › listings › a seller with nothing listed sees the empty state
[3/10] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:32:7 › listings › the list, tab counts and a draft's code are the API's
[4/10] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:47:7 › listings › Make live turns a DRAFT into ACTIVE
[5/10] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:57:7 › listings › Unlist asks first; then the item is REMOVED and its slot released
[6/10] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:75:7 › listings › a status tab filters through the URL
[7/10] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:87:7 › listings › E5.3: a stocked listing: restock, count short (a report), see the locker openings since
[8/10] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:142:7 › E8.4 edit listing › edit the title and price; add stock to a single unit
[9/10] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:172:5 › E11.4: a listing an admin did not approve shows the admin's reason
[10/10] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:187:5 › E11.22: a rental ending with the item inside: the collect line with the API date, the code opens the locker, a real collect clears it
  10 passed (42.0s)
```

## PASS: 6 stable (3 runs)

```
baselines: 66 files in design/baselines/redesign/shop/pages-listings.visual.spec.ts
run 1: PASS in 48 s (33 passed (46.8s))
run 2: PASS in 47 s (33 passed (45.5s))
run 3: PASS in 46 s (33 passed (44.8s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (969 s)
[723/735] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:43:7 › wallet activity loading @pages/shop-wallet
[724/735] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:53:7 › wallet topup tab @pages/shop-wallet
[725/735] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:53:7 › wallet cashout tab @pages/shop-wallet
[726/735] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-empty-state-art.visual.spec.ts:9:5 › empty-state art harness @sprites/empty-state-art
[727/735] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:10:5 › icon set harness @sprites/icon-set
[728/735] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:17:5 › icon set copy cell states @sprites/icon-set
[729/735] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-mascot.visual.spec.ts:9:5 › mascot harness @sprites/mascot
[730/735] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-onboarding-art.visual.spec.ts:9:5 › onboarding art harness @sprites/onboarding-art
[731/735] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[732/735] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[733/735] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[734/735] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[735/735] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  4 skipped
  731 passed (16.1m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (9 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (32 s)
├ ○ /lockers                              4.8 kB         180 kB
├ ○ /messages                            8.65 kB         184 kB
├ ○ /penalties                           4.58 kB         184 kB
├ ○ /profile                             5.62 kB         180 kB
├ ○ /refunds/new                         6.31 kB         180 kB
├ ○ /sell                                5.19 kB         186 kB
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
