# Gate: components/review-card

2026-11-04T17:32:04.051Z, at ae3a18d + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-dribbble-review-section.png, ref-02-dribbble-service-rating-review.png
```

## PASS: 2 cited

```
client/shop/harness/registry.ts
client/shop/components/review-card/review-card.css
client/shop/components/review-card/review-card.tsx
client/shop/harness/components/review-card.tsx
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
npx playwright test qa/tests/works/shop/components-review-card.works.spec.ts --project=works-shop --reporter=line (16 s)
Running 3 tests using 1 worker
[1/3] [works-shop] › qa\tests\works\shop\components-review-card.works.spec.ts:41:7 › review card › posting a review writes the row and draws the card; the list and summary read the real data
[2/3] [works-shop] › qa\tests\works\shop\components-review-card.works.spec.ts:91:7 › review card › no stars and a comment over 1,000 characters are refused in the page with no request made
[3/3] [works-shop] › qa\tests\works\shop\components-review-card.works.spec.ts:110:7 › review card › the API's refusals are shown as written and nothing is created
  3 passed (14.6s)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/components-review-card.visual.spec.ts
run 1: PASS in 7 s (3 passed (5.5s))
run 2: PASS in 8 s (3 passed (5.7s))
run 3: PASS in 7 s (3 passed (5.4s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (412 s)
[282/294] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input search states @elements/text-input
[283/294] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input area states @elements/text-input
[284/294] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:33:5 › text-input password toggle states and shown @elements/text-input
[285/294] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:46:5 › text-input search clear states @elements/text-input
[286/294] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:25:5 › tooltip harness @elements/tooltip
[287/294] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:70:5 › tooltip icon button states @elements/tooltip
[288/294] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip info trigger states @elements/tooltip
[289/294] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip text trigger states @elements/tooltip
[290/294] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[291/294] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[292/294] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[293/294] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[294/294] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  4 skipped
  290 passed (6.8m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (8 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (53 s)
├ ○ /listings                            3.44 kB         453 kB
├ ○ /profile                             5.27 kB         420 kB
├ ○ /refunds/new                         8.13 kB         406 kB
├ ○ /sell                                8.64 kB         450 kB
└ ○ /wallet                              8.35 kB         492 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.18 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:21580) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793813487588 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
