# Gate: pages/shop-error

2026-11-05T23:17:16.647Z, at a201969 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/shop/app/error.tsx
client/shop/components/shop-error/shop-error.css
client/shop/components/shop-error/shop-error.tsx
client/shop/harness/pages/shop-error.tsx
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
npx playwright test qa/tests/works/shop/pages-error.works.spec.ts --project=works-shop --reporter=line (4 s)
Running 3 tests using 3 workers
[1/3] [works-shop] › qa\tests\works\shop\pages-error.works.spec.ts:12:7 › error › a runtime error: a sentence, a reference, the message inside Details
[2/3] [works-shop] › qa\tests\works\shop\pages-error.works.spec.ts:23:7 › error › the stale-bundle view offers Reload and no Go home
[3/3] [works-shop] › qa\tests\works\shop\pages-error.works.spec.ts:31:7 › error › Try again is a button and goes busy
  3 passed (3.1s)
```

## PASS: 6 stable (3 runs)

```
baselines: 18 files in design/baselines/redesign/shop/pages-error.visual.spec.ts
run 1: PASS in 10 s (9 passed (8.3s))
run 2: PASS in 10 s (9 passed (8.6s))
run 3: PASS in 10 s (9 passed (8.1s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (717 s)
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
  590 passed (11.9m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (5 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (30 s)
├ ○ /history                             9.83 kB         185 kB
├ ƒ /item/[id]                           4.64 kB         182 kB
├ ○ /listings                            3.78 kB         179 kB
├ ○ /profile                             5.24 kB         175 kB
├ ○ /refunds/new                         5.63 kB         176 kB
├ ○ /sell                                3.84 kB         180 kB
├ ○ /wallet                               1.2 kB         187 kB
├ ○ /wallet/cashout                        139 B         103 kB
└ ○ /wallet/top-up                         139 B         103 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.35 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
