# Gate: motion/topup-success

2026-11-05T13:53:21.141Z, at 0234651 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-dribbble-procreator-transfer-success-frames.png, ref-02-dribbble-coinly-wallet-coins-frames.png
```

## PASS: 2 cited

```
client/shop/components/topup-success/topup-success.css
client/shop/components/topup-success/topup-success.tsx
client/shop/harness/motion/topup-success.tsx
client/shop/harness/registry.ts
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
npx playwright test qa/tests/works/shop/motion-topup-success.works.spec.ts --project=works-shop --reporter=line (23 s)
Running 3 tests using 1 worker
[1/3] [works-shop] › qa\tests\works\shop\motion-topup-success.works.spec.ts:36:7 › top-up success › waiting, then approved by an admin: the real amount and the real new balance
[2/3] [works-shop] › qa\tests\works\shop\motion-topup-success.works.spec.ts:73:7 › top-up success › rejected by an admin: calm, the amount, the balance unchanged
[3/3] [works-shop] › qa\tests\works\shop\motion-topup-success.works.spec.ts:89:7 › top-up success › reduced motion: the approved card has no animation
  3 passed (21.1s)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/motion-topup-success.visual.spec.ts
run 1: PASS in 44 s (3 passed (22.6s))
run 2: PASS in 16 s (3 passed (9.5s))
run 3: PASS in 19 s (3 passed (10.5s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (730 s)
[429/438] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-home.visual.spec.ts:18:7 › home loading @pages/shop-home
[430/438] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-empty-state-art.visual.spec.ts:9:5 › empty-state art harness @sprites/empty-state-art
[431/438] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:10:5 › icon set harness @sprites/icon-set
[432/438] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:17:5 › icon set copy cell states @sprites/icon-set
[433/438] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-mascot.visual.spec.ts:9:5 › mascot harness @sprites/mascot
[434/438] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-onboarding-art.visual.spec.ts:9:5 › onboarding art harness @sprites/onboarding-art
[435/438] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[436/438] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[437/438] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[438/438] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[439/438] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  1 flaky
    [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-price.visual.spec.ts:23:5 › price harness @elements/price 
  4 skipped
  433 passed (12.0m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (14 s)

npx tsc --noEmit -p . (6 s)
```

## PASS: 9 build

```
npx next build (71 s)
├ ○ /design-system                       4.11 kB         279 kB
├ ƒ /harness/[[...item]]                  174 kB         280 kB
├ ○ /history                               11 kB         435 kB
├ ƒ /item/[id]                           6.61 kB         418 kB
├ ○ /listings                            3.44 kB         453 kB
├ ○ /profile                             5.27 kB         420 kB
├ ○ /refunds/new                         8.13 kB         406 kB
├ ○ /sell                                8.64 kB         450 kB
└ ○ /wallet                              8.47 kB         493 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.17 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
