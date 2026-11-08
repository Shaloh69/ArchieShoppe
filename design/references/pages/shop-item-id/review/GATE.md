# Gate: pages/shop-item-id

2026-11-08T05:35:21.716Z, at 1950bb4 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/shop/app/(rebuilt)/item/[id]/page.tsx
client/shop/components/shop-item/shop-item.css
client/shop/components/shop-item/shop-item.tsx
client/shop/harness/pages/shop-item-id.tsx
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
npx playwright test qa/tests/works/shop/pages-item-id.works.spec.ts --project=works-shop --reporter=line (27 s)
Running 8 tests using 1 worker
[1/8] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:20:7 › item detail › shows the API's item; signed out the buy button goes to log in
[2/8] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:35:7 › item detail › an unknown id is the not-found state
[3/8] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:41:7 › item detail › a buyer without enough balance is sent to top up, and the plan says how much is missing
[4/8] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:51:7 › item detail › the seller sees 'This is your listing'
[5/8] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:59:7 › item detail › buying pays from the wallet, creates the order and lands on history
[6/8] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:80:7 › item detail › a purchase the API refuses is said inside the dialog and nothing is charged
[7/8] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:104:7 › item detail › saving writes the wishlist row
[8/8] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:118:7 › item detail › E5.3: a stocked listing says how many are left and buys a quantity
  8 passed (25.7s)
```

## PASS: 6 stable (3 runs)

```
baselines: 48 files in design/baselines/redesign/shop/pages-item-id.visual.spec.ts
run 1: PASS in 25 s (24 passed (23.2s))
run 2: PASS in 24 s (24 passed (22.1s))
run 3: PASS in 25 s (24 passed (23.0s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (872 s)
[642/654] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:43:7 › wallet activity loading @pages/shop-wallet
[643/654] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:52:7 › wallet topup tab @pages/shop-wallet
[644/654] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:52:7 › wallet cashout tab @pages/shop-wallet
[645/654] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-empty-state-art.visual.spec.ts:9:5 › empty-state art harness @sprites/empty-state-art
[646/654] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:10:5 › icon set harness @sprites/icon-set
[647/654] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:17:5 › icon set copy cell states @sprites/icon-set
[648/654] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-mascot.visual.spec.ts:9:5 › mascot harness @sprites/mascot
[649/654] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-onboarding-art.visual.spec.ts:9:5 › onboarding art harness @sprites/onboarding-art
[650/654] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[651/654] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[652/654] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[653/654] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[654/654] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  4 skipped
  650 passed (14.5m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (17 s)

npx tsc --noEmit -p . (5 s)
```

## PASS: 9 build

```
npx next build (38 s)
├ ○ /listings                            7.93 kB         181 kB
├ ○ /lockers                              4.8 kB         178 kB
├ ○ /penalties                            2.7 kB         176 kB
├ ○ /profile                             4.57 kB         176 kB
├ ○ /refunds/new                         4.95 kB         177 kB
├ ○ /sell                                5.19 kB         183 kB
├ ○ /wallet                              1.81 kB         188 kB
├ ○ /wallet/cashout                        139 B         103 kB
└ ○ /wallet/top-up                         139 B         103 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.36 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
