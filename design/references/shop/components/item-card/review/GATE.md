# Gate: shop/components/item-card

2026-11-01T15:09:58.148Z, at ee96a9c + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
5 refs: ref-01-ebay-gallery-and-list.png, ref-02-ebay-save-toggle.jpg, ref-03-ebay-condition.jpg, ref-04-ebay-hover.jpg, ref-05-m3-vertical-horizontal.png
```

## PASS: 2 cited

```
client/shop/components/item-card/item-card.css
client/shop/components/item-card/item-card.tsx
client/shop/harness/components/item-card.tsx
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
npx playwright test qa/tests/works/shop/components-item-card.works.spec.ts --project=works-shop --reporter=line (18 s)
Running 5 tests using 1 worker
[1/5] [works-shop] › qa\tests\works\shop\components-item-card.works.spec.ts:35:7 › item card › the cards are the API items, at the API price
[2/5] [works-shop] › qa\tests\works\shop\components-item-card.works.spec.ts:54:7 › item card › the heart saves and unsaves the real row, and a reload agrees
[3/5] [works-shop] › qa\tests\works\shop\components-item-card.works.spec.ts:77:7 › item card › a failed save changes nothing, and Retry saves
[4/5] [works-shop] › qa\tests\works\shop\components-item-card.works.spec.ts:98:7 › item card › signed out, the heart signs in and comes back; nothing is saved
[5/5] [works-shop] › qa\tests\works\shop\components-item-card.works.spec.ts:130:7 › item card › the tile opens the item; the link comes before its heart
  5 passed (16.0s)
```

## PASS: 6 stable (3 runs)

```
baselines: 42 files in design/baselines/redesign/shop/components-item-card.visual.spec.ts
run 1: PASS in 16 s (12 passed (14.1s))
run 2: PASS in 14 s (12 passed (11.7s))
run 3: PASS in 17 s (12 passed (14.6s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 (271 s)
[216/228] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input search states @shop/elements/text-input
[217/228] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input area states @shop/elements/text-input
[218/228] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:33:5 › text-input password toggle states and shown @shop/elements/text-input
[219/228] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:46:5 › text-input search clear states @shop/elements/text-input
[220/228] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:25:5 › tooltip harness @shop/elements/tooltip
[221/228] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:70:5 › tooltip icon button states @shop/elements/tooltip
[222/228] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip info trigger states @shop/elements/tooltip
[223/228] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip text trigger states @shop/elements/tooltip
[224/228] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @shop/theming/iconography
[225/228] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @shop/theming/imagery
[226/228] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[227/228] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[228/228] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
  4 skipped
  224 passed (4.5m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (7 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (33 s)
├ ○ /design-system                       4.11 kB         279 kB
├ ƒ /harness/[[...item]]                 81.3 kB         187 kB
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
