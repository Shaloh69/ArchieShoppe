# Gate: shop/elements/price

2026-10-31T12:39:08.973Z, at 523b9c0 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
3 refs: ref-01-apple-pay-summary-items.png, ref-02-ebay-price-variants.jpg, ref-03-ebay-tile-anatomy.png
```

## PASS: 2 cited

```
client/shop/harness/elements/tooltip.tsx
client/shop/harness/registry.ts
client/shop/lib/unithrift-format.ts
client/shop/components/price/price.css
client/shop/components/price/price.tsx
client/shop/harness/elements/price.tsx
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
npx playwright test qa/tests/works/shop/elements-price.works.spec.ts --project=works-shop --reporter=line (8 s)
Running 4 tests using 1 worker
[1/4] [works-shop] › qa\tests\works\shop\elements-price.works.spec.ts:25:5 › money prints to the centavo, in tabular figures
[2/4] [works-shop] › qa\tests\works\shop\elements-price.works.spec.ts:41:5 › the fee line opens the breakdown; its rows are the tag's own numbers
[3/4] [works-shop] › qa\tests\works\shop\elements-price.works.spec.ts:63:5 › every listing browse serves: the tag is the API's numbers, and they add up
[4/4] [works-shop] › qa\tests\works\shop\elements-price.works.spec.ts:78:5 › a real listing: API and DB, the fee to 0 % and back, and the headline is the charge
  4 passed (6.7s)
```

## PASS: 6 stable (3 runs)

```
baselines: 21 files in design/baselines/redesign/shop/elements-price.visual.spec.ts
run 1: PASS in 7 s (6 passed (5.7s))
run 2: PASS in 7 s (6 passed (5.6s))
run 3: PASS in 7 s (6 passed (5.6s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 (184 s)
[146/159] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input password states @shop/elements/text-input
[147/159] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input search states @shop/elements/text-input
[148/159] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input area states @shop/elements/text-input
[149/159] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:33:5 › text-input password toggle states and shown @shop/elements/text-input
[150/159] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:46:5 › text-input search clear states @shop/elements/text-input
[151/159] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:25:5 › tooltip harness @shop/elements/tooltip
[152/159] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:70:5 › tooltip icon button states @shop/elements/tooltip
[153/159] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip info trigger states @shop/elements/tooltip
[154/159] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip text trigger states @shop/elements/tooltip
[155/159] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @shop/theming/iconography
[156/159] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @shop/theming/imagery
[157/159] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[158/159] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[159/159] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
  159 passed (3.0m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (8 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (40 s)
├ ○ /listings                            3.44 kB         453 kB
├ ○ /profile                             5.27 kB         420 kB
├ ○ /refunds/new                         8.13 kB         406 kB
├ ○ /sell                                8.64 kB         450 kB
└ ○ /wallet                              8.35 kB         492 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.17 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:20256) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793450326232 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
