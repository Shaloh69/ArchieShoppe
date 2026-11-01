# Gate: shop/elements/rating-stars

2026-11-01T12:29:33.490Z, at c3e0024 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
4 refs: ref-01-fluent-rating-rest.png, ref-02-fluent-rating-displays.png, ref-03-fluent-rating-with-value.png, ref-04-fluent-rating-focus.png
```

## PASS: 2 cited

```
client/shop/harness/registry.ts
client/shop/components/rating/rating.css
client/shop/components/rating/rating.tsx
client/shop/harness/elements/rating-stars.tsx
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
npx playwright test qa/tests/works/shop/elements-rating-stars.works.spec.ts --project=works-shop --reporter=line (17 s)
Running 2 tests using 1 worker
[1/2] [works-shop] › qa\tests\works\shop\elements-rating-stars.works.spec.ts:77:7 › rating stars › every reviewed seller's rating is the API's, and a seller with none says so
[2/2] [works-shop] › qa\tests\works\shop\elements-rating-stars.works.spec.ts:91:7 › rating stars › a buyer reviews a completed order once; the summary follows; the seller cannot
  2 passed (15.4s)
```

## PASS: 6 stable (3 runs)

```
baselines: 30 files in design/baselines/redesign/shop/elements-rating-stars.visual.spec.ts
run 1: PASS in 13 s (9 passed (11.0s))
run 2: PASS in 12 s (9 passed (10.9s))
run 3: PASS in 12 s (9 passed (10.8s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 (215 s)
[161/174] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input password states @shop/elements/text-input
[162/174] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input search states @shop/elements/text-input
[163/174] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input area states @shop/elements/text-input
[164/174] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:33:5 › text-input password toggle states and shown @shop/elements/text-input
[165/174] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:46:5 › text-input search clear states @shop/elements/text-input
[166/174] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:70:5 › tooltip icon button states @shop/elements/tooltip
[167/174] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:25:5 › tooltip harness @shop/elements/tooltip
[168/174] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip info trigger states @shop/elements/tooltip
[169/174] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip text trigger states @shop/elements/tooltip
[170/174] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @shop/theming/iconography
[171/174] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @shop/theming/imagery
[172/174] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[173/174] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[174/174] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
  174 passed (3.6m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (8 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (30 s)
├ ○ /design-system                       4.11 kB         279 kB
├ ƒ /harness/[[...item]]                 69.5 kB         175 kB
├ ○ /history                             10.8 kB         435 kB
├ ƒ /item/[id]                           6.61 kB         418 kB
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
```
