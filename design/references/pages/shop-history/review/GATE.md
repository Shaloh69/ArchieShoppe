# Gate: pages/shop-history

2026-11-05T21:57:29.798Z, at 5b6558f + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/shop/app/(rebuilt)/history/page.tsx
client/shop/components/shop-history/shop-history.css
client/shop/components/shop-history/shop-history.tsx
client/shop/harness/pages/shop-history.tsx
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
npx playwright test qa/tests/works/shop/pages-history.works.spec.ts --project=works-shop --reporter=line (18 s)
Running 5 tests using 1 worker
[1/5] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:17:7 › orders › signed out shows the log-in gate
[2/5] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:22:7 › orders › a buyer with no orders sees the empty state
[3/5] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:29:7 › orders › a purchase shows its status and the API's pickup code; Request a refund goes to the form
[4/5] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:44:7 › orders › the seller sees it under Sales and never the buyer's code
[5/5] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:56:7 › orders › the tab is the URL
  5 passed (16.5s)
```

## PASS: 6 stable (3 runs)

```
baselines: 36 files in design/baselines/redesign/shop/pages-history.visual.spec.ts
run 1: PASS in 27 s (18 passed (25.6s))
run 2: PASS in 30 s (18 passed (27.2s))
run 3: PASS in 29 s (18 passed (26.7s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (791 s)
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
  590 passed (13.2m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (8 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (47 s)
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
