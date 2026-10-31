# Gate: shop/elements/tooltip

2026-10-31T11:49:49.147Z, at 3a53ede + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
6 refs: ref-01-m3-plain-and-rich.png, ref-02-m3-plain-icon-label.png, ref-03-m3-rich-extra-info.png, ref-04-m3-rich-positions.png, ref-05-carbon-toggletip-overview.png, ref-06-carbon-toggletip-anatomy.png
```

## PASS: 2 cited

```
client/shop/harness/registry.ts
client/shop/components/tooltip/place.ts
client/shop/components/tooltip/toggletip.tsx
client/shop/components/tooltip/tooltip.css
client/shop/components/tooltip/tooltip.tsx
client/shop/harness/elements/tooltip.tsx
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
npx playwright test qa/tests/works/shop/elements-tooltip.works.spec.ts --project=works-shop --reporter=line (22 s)
Running 10 tests using 1 worker
[1/10] [works-shop] › qa\tests\works\shop\elements-tooltip.works.spec.ts:41:7 › tooltip › hover waits 400 ms; the pointer may move onto it; leaving both hides it
[2/10] [works-shop] › qa\tests\works\shop\elements-tooltip.works.spec.ts:61:7 › tooltip › every tooltip's text is its control's accessible name; a disabled control has none
[3/10] [works-shop] › qa\tests\works\shop\elements-tooltip.works.spec.ts:75:7 › tooltip › keyboard focus shows it at once; Escape hides it and focus stays; one at a time
[4/10] [works-shop] › qa\tests\works\shop\elements-tooltip.works.spec.ts:104:7 › tooltip › a long-press by touch shows it; it lingers, then goes
[5/10] [works-shop] › qa\tests\works\shop\elements-tooltip.works.spec.ts:123:7 › tooltip › at 390 px: slid in at both edges, and below when its button is at the top of the screen
[6/10] [works-shop] › qa\tests\works\shop\elements-tooltip.works.spec.ts:149:7 › toggletip › the trigger opens and closes it; Escape and a click elsewhere close it; one at a time
[7/10] [works-shop] › qa\tests\works\shop\elements-tooltip.works.spec.ts:184:7 › toggletip › Tab goes from the trigger into the card's link
[8/10] [works-shop] › qa\tests\works\shop\elements-tooltip.works.spec.ts:194:7 › toggletip › at 390 px: on screen at both edges with the caret on its ⓘ; above its trigger near the bottom
[9/10] [works-shop] › qa\tests\works\shop\elements-tooltip.works.spec.ts:232:7 › real › the fee card: the API and the DB, an admin fee change, the order charged and the seller paid
[10/10] [works-shop] › qa\tests\works\shop\elements-tooltip.works.spec.ts:282:7 › real › save: the button's tooltip and name follow the wishlist row
  10 passed (20.1s)
```

## PASS: 6 stable (3 runs)

```
baselines: 48 files in design/baselines/redesign/shop/elements-tooltip.visual.spec.ts
run 1: PASS in 16 s (12 passed (14.2s))
run 2: PASS in 15 s (12 passed (13.4s))
run 3: PASS in 16 s (12 passed (14.2s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 (207 s)
[140/153] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input password states @shop/elements/text-input
[141/153] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input search states @shop/elements/text-input
[142/153] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input area states @shop/elements/text-input
[143/153] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:33:5 › text-input password toggle states and shown @shop/elements/text-input
[144/153] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:46:5 › text-input search clear states @shop/elements/text-input
[145/153] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:25:5 › tooltip harness @shop/elements/tooltip
[146/153] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:70:5 › tooltip icon button states @shop/elements/tooltip
[147/153] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip info trigger states @shop/elements/tooltip
[148/153] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip text trigger states @shop/elements/tooltip
[149/153] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @shop/theming/iconography
[150/153] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @shop/theming/imagery
[151/153] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[152/153] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[153/153] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
  153 passed (3.4m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (7 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (40 s)
├ ○ /design-system                       4.11 kB         279 kB
├ ƒ /harness/[[...item]]                 59.5 kB         165 kB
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
