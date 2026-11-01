# Gate: shop/components/tabs-segmented

2026-11-01T16:13:05.167Z, at a64f6ad + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
4 refs: ref-01-m3-primary-secondary-tabs.png, ref-02-m3-icon-tabs.png, ref-03-m3-segmented-single-multi.png, ref-04-govuk-tabs.png
```

## PASS: 2 cited

```
client/shop/components/tabs/tabs.css
client/shop/components/tabs/tabs.tsx
client/shop/harness/components/tabs-segmented.tsx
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
npx playwright test qa/tests/works/shop/components-tabs-segmented.works.spec.ts --project=works-shop --reporter=line (16 s)
Running 6 tests using 1 worker
[1/6] [works-shop] › qa\tests\works\shop\components-tabs-segmented.works.spec.ts:76:7 › tabs › each tab lists the real purchases or sales, fetched when it opens
[2/6] [works-shop] › qa\tests\works\shop\components-tabs-segmented.works.spec.ts:95:7 › tabs › the URL keeps the tab: reload, back and forward, a fresh open
[3/6] [works-shop] › qa\tests\works\shop\components-tabs-segmented.works.spec.ts:119:7 › tabs › keyboard: one tab stop, arrows and Home/End select, Tab goes into the panel
[4/6] [works-shop] › qa\tests\works\shop\components-tabs-segmented.works.spec.ts:139:7 › tabs › a buyer-only account has no Sales tab, and ?tab=sales falls back to Purchases
[5/6] [works-shop] › qa\tests\works\shop\components-tabs-segmented.works.spec.ts:149:7 › tabs › a failed panel says so, and Try again loads it
[6/6] [works-shop] › qa\tests\works\shop\components-tabs-segmented.works.spec.ts:161:7 › segmented › Grid / List switches the real cards, keeps ?view=, and arrows move the choice
  6 passed (14.4s)
```

## PASS: 6 stable (3 runs)

```
baselines: 48 files in design/baselines/redesign/shop/components-tabs-segmented.visual.spec.ts
run 1: PASS in 19 s (15 passed (17.2s))
run 2: PASS in 14 s (15 passed (12.5s))
run 3: PASS in 14 s (15 passed (12.4s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (316 s)
[248/255] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:46:5 › text-input search clear states @shop/elements/text-input
[249/255] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:25:5 › tooltip harness @shop/elements/tooltip
[250/255] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:70:5 › tooltip icon button states @shop/elements/tooltip
[251/255] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip info trigger states @shop/elements/tooltip
[252/255] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip text trigger states @shop/elements/tooltip
[253/255] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @shop/theming/iconography
[254/255] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @shop/theming/imagery
[255/255] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[256/255] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[257/255] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
  2 flaky
    [rd-shop-390] › qa\tests\visual\redesign\shop\components-filter-bar.visual.spec.ts:18:5 › filter bar harness @shop/components/filter-bar 
    [rd-shop-390] › qa\tests\visual\redesign\shop\components-item-card.visual.spec.ts:20:5 › item card harness @shop/components/item-card 
  4 skipped
  249 passed (5.2m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (10 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (38 s)
├ ○ /design-system                       4.11 kB         279 kB
├ ƒ /harness/[[...item]]                 88.6 kB         194 kB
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
