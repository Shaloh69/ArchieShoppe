# Gate: pages/shop-home

2026-11-05T15:31:35.939Z, at 97a1806 + uncommitted changes. Verdict: **FAIL**

## PASS: 1 references

```
2 refs: ref-01-carousell-ph-home.png, ref-02-depop-home.png
```

## PASS: 2 cited

```
client/shop/app/page.tsx
client/shop/components/shop-browse/shop-browse.css
client/shop/components/shop-browse/shop-browse.tsx
client/shop/components/shop-home/shop-home.css
client/shop/components/shop-home/shop-home.tsx
client/shop/harness/pages/shop-browse.tsx
client/shop/harness/pages/shop-home.tsx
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
npx playwright test qa/tests/works/shop/pages-home.works.spec.ts --project=works-shop --reporter=line (97 s)
Running 4 tests using 1 worker
[1/4] [works-shop] › qa\tests\works\shop\pages-home.works.spec.ts:23:7 › home › real numbers: summary, lockers, fee; the fresh grid is the API newest
[2/4] [works-shop] › qa\tests\works\shop\pages-home.works.spec.ts:43:7 › home › search, chips, bands and See all go to browse with their filter
[3/4] [works-shop] › qa\tests\works\shop\pages-home.works.spec.ts:55:7 › home › a new activated listing comes first; a signed-in buyer stays and sees the order on hold
[4/4] [works-shop] › qa\tests\works\shop\pages-home.works.spec.ts:74:7 › home › the API failing shows the error state; Try again recovers
  4 passed (1.5m)
```

## FAIL: 6 stable (3 runs)

```
baselines: 24 files in design/baselines/redesign/shop/pages-home.visual.spec.ts
run 1: FAIL in 72 s (2 failed;   10 passed (47.3s))
[2/12] [rd-shop-390] › qa\tests\visual\redesign\shop\pages-home.visual.spec.ts:18:7 › home error @pages/shop-home
[7/12] [rd-shop-768] › qa\tests\visual\redesign\shop\pages-home.visual.spec.ts:18:7 › home error @pages/shop-home
    Error: screencast.showOverlays: Target page, context or browser has been closed
    design\screenshots\test-runs\pages-home.visual-home-populated-rd-shop-390\test-failed-1.png
    Error Context: design\screenshots\test-runs\pages-home.visual-home-populated-rd-shop-390\error-context.md
    Error: screencast.showOverlays: Target page, context or browser has been closed
    design\screenshots\test-runs\pages-home.visual-home-populated-rd-shop-768\test-failed-1.png
    Error Context: design\screenshots\test-runs\pages-home.visual-home-populated-rd-shop-768\error-context.md
[10/12] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-home.visual.spec.ts:18:7 › home error @pages/shop-home
  2 failed
```

## FAIL: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (792 s)
[457/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-mascot.visual.spec.ts:9:5 › mascot harness @sprites/mascot
[458/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-onboarding-art.visual.spec.ts:9:5 › onboarding art harness @sprites/onboarding-art
[459/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[460/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[461/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[462/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[463/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  1 failed
    [visual-shop] › qa\tests\visual\shop-visual.spec.ts:44:7 › shop — buyer routes › browse — loading state 
  3 flaky
    [visual-shop] › qa\tests\visual\shop-visual.spec.ts:28:7 › shop — public routes › auth/register 
    [visual-shop] › qa\tests\visual\shop-visual.spec.ts:38:7 › shop — buyer routes › browse ────────
    [visual-shop] › qa\tests\visual\shop-visual.spec.ts:50:7 › shop — buyer routes › item detail ───
  4 skipped
  451 passed (13.0m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (9 s)

npx tsc --noEmit -p . (5 s)
```

## PASS: 9 build

```
npx next build (50 s)
├ ○ /history                               11 kB         434 kB
├ ƒ /item/[id]                           9.73 kB         418 kB
├ ○ /listings                            3.42 kB         453 kB
├ ○ /profile                              8.3 kB         420 kB
├ ○ /refunds/new                         7.08 kB         405 kB
├ ○ /sell                                8.64 kB         449 kB
├ ○ /wallet                              8.47 kB         492 kB
├ ○ /wallet/cashout                        139 B         103 kB
└ ○ /wallet/top-up                         139 B         103 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.33 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
