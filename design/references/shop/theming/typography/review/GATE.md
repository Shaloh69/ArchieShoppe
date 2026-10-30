# Gate: shop/theming/typography

2026-10-30T12:15:11.884Z, at 8cefbfe + uncommitted changes. Verdict: **FAIL**

## PASS: 1 references

```
3 refs: ref-01-govuk-responsive-type-scale.png, ref-02-bricolage-specimen-hero.png, ref-03-figtree-tabular-figures.png
```

## PASS: 2 cited

```
client/shop/config/fonts.ts
client/shop/harness/registry.ts
client/shop/styles/globals.css
client/shop/harness/theming/typography.tsx
packages/design-system/themes/shop-type.css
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
npx playwright test qa/tests/works/shop/theming-typography.works.spec.ts --project=works-shop --reporter=line (7 s)
Running 7 tests using 7 workers
[1/7] [works-shop] › qa\tests\works\shop\theming-typography.works.spec.ts:34:7 › every token computes its large-screen size at 768px
[2/7] [works-shop] › qa\tests\works\shop\theming-typography.works.spec.ts:34:7 › every token computes its small-screen size at 390px
[3/7] [works-shop] › qa\tests\works\shop\theming-typography.works.spec.ts:34:7 › every token computes its large-screen size at 1440px
[4/7] [works-shop] › qa\tests\works\shop\theming-typography.works.spec.ts:50:5 › both families really load, with no silent fallback
[5/7] [works-shop] › qa\tests\works\shop\theming-typography.works.spec.ts:75:5 › prices are tabular: different digits share one advance width, proportional ones do not
[6/7] [works-shop] › qa\tests\works\shop\theming-typography.works.spec.ts:87:5 › the type layer is shop-only: admin and kiosk do not define the scale
[7/7] [works-shop] › qa\tests\works\shop\theming-typography.works.spec.ts:64:5 › nothing computes under 12px and inputs are at least 16px at every viewport
  7 passed (5.6s)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/theming-typography.visual.spec.ts
run 1: PASS in 7 s (3 passed (5.0s))
run 2: PASS in 6 s (3 passed (4.6s))
run 3: PASS in 6 s (3 passed (4.7s))
```

## FAIL: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 (92 s)
    ────────────────────────────────────────────────────────────────────────────────────────────────
    Error Context: design\screenshots\test-runs\shop-visual-shop-—-demo-history-account-routes-refunds-new-visual-shop\error-context.md
[18/18] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
  10 failed
    [visual-shop] › qa\tests\visual\shop-visual.spec.ts:17:7 › shop — public routes › landing ──────
    [visual-shop] › qa\tests\visual\shop-visual.spec.ts:35:7 › shop — buyer routes › browse ────────
    [visual-shop] › qa\tests\visual\shop-visual.spec.ts:40:7 › shop — buyer routes › browse — loading state 
    [visual-shop] › qa\tests\visual\shop-visual.spec.ts:46:7 › shop — buyer routes › item detail ───
    [visual-shop] › qa\tests\visual\shop-visual.spec.ts:53:7 › shop — buyer routes › profile ───────
    [visual-shop] › qa\tests\visual\shop-visual.spec.ts:63:7 › shop — seller routes › sell ─────────
    [visual-shop] › qa\tests\visual\shop-visual.spec.ts:67:7 › shop — seller routes › listings ─────
    [visual-shop] › qa\tests\visual\shop-visual.spec.ts:79:7 › shop — demo history account routes › history 
    [visual-shop] › qa\tests\visual\shop-visual.spec.ts:83:7 › shop — demo history account routes › wallet 
    [visual-shop] › qa\tests\visual\shop-visual.spec.ts:87:7 › shop — demo history account routes › refunds/new 
  8 passed (1.5m)
```

## FAIL: 8 typecheck

```
npx tsc --noEmit -p . (8 s)

npx tsc --noEmit -p . (3 s)
qa/tests/works/shop/theming-typography.works.spec.ts(57,23): error TS2488: Type 'FontFaceSet' must have a '[Symbol.iterator]()' method that returns an iterator.
```

## PASS: 9 build

```
npx next build (32 s)
├ ○ /listings                            3.44 kB         453 kB
├ ○ /profile                             5.27 kB         420 kB
├ ○ /refunds/new                         8.13 kB         405 kB
├ ○ /sell                                8.64 kB         450 kB
└ ○ /wallet                              8.34 kB         492 kB
+ First Load JS shared by all             102 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.16 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:5920) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793362491656 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
