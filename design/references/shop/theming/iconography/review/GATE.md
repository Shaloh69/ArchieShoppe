# Gate: shop/theming/iconography

2026-10-30T13:03:42.042Z, at 1860ae5 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
5 refs: ref-01-m3-icon-grid-1000.png, ref-02-m3-live-area.png, ref-03-apple-sf-weights-scales.png, ref-04-apple-sf-variants.png, ref-05-m3-consistent-style.png
```

## PASS: 2 cited

```
client/shop/components/icon/glyphs.tsx
client/shop/components/icon/icon.tsx
client/shop/components/icon/map.ts
client/shop/harness/registry.ts
client/shop/harness/theming/iconography.tsx
client/shop/styles/globals.css
packages/design-system/themes/shop-icon.css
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
npx playwright test qa/tests/works/shop/theming-iconography.works.spec.ts --project=works-shop --reporter=line (12 s)
Running 10 tests using 8 workers
[1/10] [works-shop] › qa\tests\works\shop\theming-iconography.works.spec.ts:42:5 › the rendered stroke is 1.5 / 1.25 / 1.5 / 2 / 3 px at xs..xl, never under 1.25
[2/10] [works-shop] › qa\tests\works\shop\theming-iconography.works.spec.ts:29:5 › every size token computes its value, and the icon renders at it with its default weight
[3/10] [works-shop] › qa\tests\works\shop\theming-iconography.works.spec.ts:98:5 › outline to fill: a tab and the saved toggle swap their glyph, not only their colour
[4/10] [works-shop] › qa\tests\works\shop\theming-iconography.works.spec.ts:55:5 › our glyphs: Phosphor's stroke, round caps and joins, ink inside the 24..232 live area
[5/10] [works-shop] › qa\tests\works\shop\theming-iconography.works.spec.ts:157:5 › every tone keeps 3:1 against paper-1, paper-2 and paper-3
[6/10] [works-shop] › qa\tests\works\shop\theming-iconography.works.spec.ts:129:5 › duotone: the back layer is marigold tag-9 at 0.45, the front the text colour
[7/10] [works-shop] › qa\tests\works\shop\theming-iconography.works.spec.ts:197:5 › icon buttons: named, 44px, reached by Tab in order with a focus ring; disabled is skipped
[8/10] [works-shop] › qa\tests\works\shop\theming-iconography.works.spec.ts:180:5 › a11y: decorative icons are hidden, a labelled one is an img with its name
[9/10] [works-shop] › qa\tests\works\shop\theming-iconography.works.spec.ts:224:5 › additive: the scrapped icons still render
[10/10] [works-shop] › qa\tests\works\shop\theming-iconography.works.spec.ts:234:5 › the layer is shop-only: admin and kiosk do not define it
  10 passed (10.0s)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/theming-iconography.visual.spec.ts
run 1: PASS in 8 s (3 passed (6.1s))
run 2: PASS in 7 s (3 passed (6.0s))
run 3: PASS in 8 s (3 passed (6.5s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 (42 s)
[11/24] [visual-shop] › qa\tests\visual\shop-visual.spec.ts:83:7 › shop — demo history account routes › wallet
[12/24] [visual-shop] › qa\tests\visual\shop-visual.spec.ts:87:7 › shop — demo history account routes › refunds/new
[13/24] [rd-shop-390] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @shop/theming/iconography
[14/24] [rd-shop-390] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[15/24] [rd-shop-390] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[16/24] [rd-shop-390] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
[17/24] [rd-shop-768] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @shop/theming/iconography
[18/24] [rd-shop-768] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[19/24] [rd-shop-768] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[20/24] [rd-shop-768] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
[21/24] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @shop/theming/iconography
[22/24] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[23/24] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[24/24] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
  24 passed (40.3s)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (5 s)

npx tsc --noEmit -p . (2 s)
```

## PASS: 9 build

```
npx next build (37 s)
├ ○ /design-system                       4.11 kB         279 kB
├ ƒ /harness/[[...item]]                 24.3 kB         130 kB
├ ○ /history                             10.8 kB         435 kB
├ ƒ /item/[id]                           6.61 kB         418 kB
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
```
