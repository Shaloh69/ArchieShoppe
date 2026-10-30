# Gate: shop/theming/spacing-radius-shadow

2026-10-30T12:35:19.016Z, at a9b90f4 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
4 refs: ref-01-govuk-responsive-spacing.png, ref-02-m3-corner-radius-scale.png, ref-03-atlassian-elevation-layers.png, ref-04-comeau-shadow-palette.png
```

## PASS: 2 cited

```
client/shop/harness/registry.ts
client/shop/harness/theming/spacing-radius-shadow.tsx
client/shop/styles/globals.css
packages/design-system/themes/shop-space.css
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
npx playwright test qa/tests/works/shop/theming-spacing-radius-shadow.works.spec.ts --project=works-shop --reporter=line (6 s)
Running 8 tests using 8 workers
[1/8] [works-shop] › qa\tests\works\shop\theming-spacing-radius-shadow.works.spec.ts:47:7 › every spacing step computes its large-screen value at 768px
[2/8] [works-shop] › qa\tests\works\shop\theming-spacing-radius-shadow.works.spec.ts:75:5 › shadows: layer counts, light from above, a warm tint, and a growing reach
[3/8] [works-shop] › qa\tests\works\shop\theming-spacing-radius-shadow.works.spec.ts:59:5 › every radius computes its value, and pill rounds a 40px box into a circle
[4/8] [works-shop] › qa\tests\works\shop\theming-spacing-radius-shadow.works.spec.ts:93:5 › surfaces compute their paper backgrounds; sunken has no shadow, raised has its hairline
[5/8] [works-shop] › qa\tests\works\shop\theming-spacing-radius-shadow.works.spec.ts:137:5 › the layer is shop-only: admin and kiosk do not define it
[6/8] [works-shop] › qa\tests\works\shop\theming-spacing-radius-shadow.works.spec.ts:47:7 › every spacing step computes its small-screen value at 390px
[7/8] [works-shop] › qa\tests\works\shop\theming-spacing-radius-shadow.works.spec.ts:126:5 › additive: the scrapped layer still computes its own shadow-md, rounded-lg and --space-base
[8/8] [works-shop] › qa\tests\works\shop\theming-spacing-radius-shadow.works.spec.ts:47:7 › every spacing step computes its large-screen value at 1440px
  8 passed (5.0s)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/theming-spacing-radius-shadow.visual.spec.ts
run 1: PASS in 6 s (3 passed (4.4s))
run 2: PASS in 6 s (3 passed (4.3s))
run 3: PASS in 6 s (3 passed (4.2s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 (33 s)
[8/21] [visual-shop] › qa\tests\visual\shop-visual.spec.ts:63:7 › shop — seller routes › sell
[9/21] [visual-shop] › qa\tests\visual\shop-visual.spec.ts:67:7 › shop — seller routes › listings
[10/21] [visual-shop] › qa\tests\visual\shop-visual.spec.ts:79:7 › shop — demo history account routes › history
[11/21] [visual-shop] › qa\tests\visual\shop-visual.spec.ts:83:7 › shop — demo history account routes › wallet
[12/21] [visual-shop] › qa\tests\visual\shop-visual.spec.ts:87:7 › shop — demo history account routes › refunds/new
[13/21] [rd-shop-390] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[14/21] [rd-shop-390] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[15/21] [rd-shop-390] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
[16/21] [rd-shop-768] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[17/21] [rd-shop-768] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[18/21] [rd-shop-768] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
[19/21] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[20/21] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[21/21] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
  21 passed (31.0s)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (5 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (29 s)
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
(node:30280) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793363701588 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
