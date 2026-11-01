# Gate: shop/components/modal

2026-11-01T14:35:04.862Z, at 28a12d3 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
6 refs: ref-01-m3-basic-and-full-screen.png, ref-02-m3-confirm-over-content.png, ref-03-apple-alert-iphone.png, ref-04-apple-sheet-medium.png, ref-05-fluent-alert.png, ref-06-fluent-form-scrolling.png
```

## PASS: 2 cited

```
client/shop/harness/registry.ts
client/shop/components/modal/modal.css
client/shop/components/modal/modal.tsx
client/shop/harness/components/modal.tsx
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
npx playwright test qa/tests/works/shop/components-modal.works.spec.ts --project=works-shop --reporter=line (21 s)
Running 4 tests using 1 worker
[1/4] [works-shop] › qa\tests\works\shop\components-modal.works.spec.ts:38:7 › modal › confirm: Cancel, Escape and the scrim write nothing; focus stays inside and comes back
[2/4] [works-shop] › qa\tests\works\shop\components-modal.works.spec.ts:83:7 › modal › confirm performs the purchase, only on the press; busy holds Escape off
[3/4] [works-shop] › qa\tests\works\shop\components-modal.works.spec.ts:123:7 › modal › confirm: a refusal is said inside, the modal stays, nothing is written
[4/4] [works-shop] › qa\tests\works\shop\components-modal.works.spec.ts:148:7 › modal › form: checks before sending, Escape writes nothing, a save writes the row and the password
  4 passed (19.4s)
```

## PASS: 6 stable (3 runs)

```
baselines: 30 files in design/baselines/redesign/shop/components-modal.visual.spec.ts
run 1: PASS in 19 s (12 passed (17.7s))
run 2: PASS in 20 s (12 passed (17.5s))
run 3: PASS in 19 s (12 passed (17.3s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 (255 s)
[192/204] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input search states @shop/elements/text-input
[193/204] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input area states @shop/elements/text-input
[194/204] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:33:5 › text-input password toggle states and shown @shop/elements/text-input
[195/204] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:46:5 › text-input search clear states @shop/elements/text-input
[196/204] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:25:5 › tooltip harness @shop/elements/tooltip
[197/204] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:70:5 › tooltip icon button states @shop/elements/tooltip
[198/204] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip info trigger states @shop/elements/tooltip
[199/204] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip text trigger states @shop/elements/tooltip
[200/204] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @shop/theming/iconography
[201/204] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @shop/theming/imagery
[202/204] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[203/204] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[204/204] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
  4 skipped
  200 passed (4.2m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (8 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (41 s)
├ ○ /design-system                       4.11 kB         279 kB
├ ƒ /harness/[[...item]]                 76.4 kB         182 kB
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
