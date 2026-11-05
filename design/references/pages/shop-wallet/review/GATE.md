# Gate: pages/shop-wallet

2026-11-05T22:13:39.392Z, at 55878d1 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/shop/app/(rebuilt)/wallet/page.tsx
client/shop/components/shop-wallet/shop-wallet.css
client/shop/components/shop-wallet/shop-wallet.tsx
client/shop/harness/pages/shop-wallet.tsx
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
npx playwright test qa/tests/works/shop/pages-wallet.works.spec.ts --project=works-shop --reporter=line (25 s)
Running 5 tests using 1 worker
[1/5] [works-shop] › qa\tests\works\shop\pages-wallet.works.spec.ts:19:7 › wallet › signed out shows the log-in gate
[2/5] [works-shop] › qa\tests\works\shop\pages-wallet.works.spec.ts:25:7 › wallet › the balance and the activity are the API's
[3/5] [works-shop] › qa\tests\works\shop\pages-wallet.works.spec.ts:38:7 › wallet › a top-up request is a pending row and the balance rises only when an admin approves
[4/5] [works-shop] › qa\tests\works\shop\pages-wallet.works.spec.ts:56:7 › wallet › a cash-out request is a row and lowers the balance
[5/5] [works-shop] › qa\tests\works\shop\pages-wallet.works.spec.ts:74:7 › wallet › the tab is the URL
  5 passed (22.9s)
```

## PASS: 6 stable (3 runs)

```
baselines: 42 files in design/baselines/redesign/shop/pages-wallet.visual.spec.ts
run 1: PASS in 33 s (21 passed (30.5s))
run 2: PASS in 33 s (21 passed (31.5s))
run 3: PASS in 28 s (21 passed (26.0s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (784 s)
[582/594] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:43:7 › wallet activity loading @pages/shop-wallet
[583/594] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:52:7 › wallet topup tab @pages/shop-wallet
[584/594] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:52:7 › wallet cashout tab @pages/shop-wallet
[585/594] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-empty-state-art.visual.spec.ts:9:5 › empty-state art harness @sprites/empty-state-art
[586/594] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:10:5 › icon set harness @sprites/icon-set
[587/594] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:17:5 › icon set copy cell states @sprites/icon-set
[588/594] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-mascot.visual.spec.ts:9:5 › mascot harness @sprites/mascot
[589/594] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-onboarding-art.visual.spec.ts:9:5 › onboarding art harness @sprites/onboarding-art
[590/594] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[591/594] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[592/594] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[593/594] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[594/594] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  4 skipped
  590 passed (13.0m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (9 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (34 s)
├ ○ /history                             9.84 kB         183 kB
├ ƒ /item/[id]                           4.64 kB         180 kB
├ ○ /listings                            3.78 kB         177 kB
├ ○ /profile                             10.4 kB         417 kB
├ ○ /refunds/new                         8.67 kB         404 kB
├ ○ /sell                                3.87 kB         178 kB
├ ○ /wallet                               1.2 kB         185 kB
├ ○ /wallet/cashout                        139 B         103 kB
└ ○ /wallet/top-up                         139 B         103 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.42 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
