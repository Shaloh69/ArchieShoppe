# Gate: shop/theming/palette

2026-10-30T11:48:06.535Z, at 69af205 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
4 refs: ref-01-radix-scale-use-cases.png, ref-02-mailchimp-brand-colors.png, ref-03-atlassian-color-roles.png, ref-04-radix-sand-scale.png
```

## PASS: 2 cited

```
client/shop/harness/registry.ts
client/shop/styles/globals.css
client/shop/harness/theming/palette.tsx
packages/design-system/themes/shop.css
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
npx playwright test qa/tests/works/shop/theming-palette.works.spec.ts --project=works-shop --reporter=line (5 s)
Running 4 tests using 4 workers
[1/4] [works-shop] › qa\tests\works\shop\theming-palette.works.spec.ts:69:5 › every promised pair passes AA, measured from computed colours
[2/4] [works-shop] › qa\tests\works\shop\theming-palette.works.spec.ts:90:5 › the palette is shop-only: admin and kiosk do not define it
[3/4] [works-shop] › qa\tests\works\shop\theming-palette.works.spec.ts:36:5 › the generator passes its own WCAG AA gate for the emitted set
[4/4] [works-shop] › qa\tests\works\shop\theming-palette.works.spec.ts:46:5 › the shop serves every token at its generated value
  4 passed (3.3s)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/theming-palette.visual.spec.ts
run 1: PASS in 7 s (3 passed (5.3s))
run 2: PASS in 7 s (3 passed (5.1s))
run 3: PASS in 7 s (3 passed (5.2s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 (31 s)
[2/15] [visual-shop] › qa\tests\visual\shop-visual.spec.ts:17:7 › shop — public routes › landing
[3/15] [visual-shop] › qa\tests\visual\shop-visual.spec.ts:25:7 › shop — public routes › auth/register
[4/15] [visual-shop] › qa\tests\visual\shop-visual.spec.ts:35:7 › shop — buyer routes › browse
[5/15] [visual-shop] › qa\tests\visual\shop-visual.spec.ts:40:7 › shop — buyer routes › browse — loading state
[6/15] [visual-shop] › qa\tests\visual\shop-visual.spec.ts:46:7 › shop — buyer routes › item detail
[7/15] [visual-shop] › qa\tests\visual\shop-visual.spec.ts:53:7 › shop — buyer routes › profile
[8/15] [visual-shop] › qa\tests\visual\shop-visual.spec.ts:63:7 › shop — seller routes › sell
[9/15] [visual-shop] › qa\tests\visual\shop-visual.spec.ts:67:7 › shop — seller routes › listings
[10/15] [visual-shop] › qa\tests\visual\shop-visual.spec.ts:79:7 › shop — demo history account routes › history
[11/15] [visual-shop] › qa\tests\visual\shop-visual.spec.ts:83:7 › shop — demo history account routes › wallet
[12/15] [visual-shop] › qa\tests\visual\shop-visual.spec.ts:87:7 › shop — demo history account routes › refunds/new
[13/15] [rd-shop-390] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[14/15] [rd-shop-768] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[15/15] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
  15 passed (29.3s)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (9 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (39 s)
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
(node:23940) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793360864777 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
