# Gate: shop/components/filter-bar

2026-11-01T16:05:50.553Z, at a64f6ad + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
5 refs: ref-01-ebay-dropdown-chip-open.jpg, ref-02-ebay-quick-filters.jpg, ref-03-ebay-search-clear.jpg, ref-04-ebay-search-states.jpg, ref-05-m3-chip-variants.png
```

## PASS: 2 cited

```
client/shop/components/filter-bar/filter-bar.css
client/shop/components/filter-bar/filter-bar.tsx
client/shop/harness/components/filter-bar.tsx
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
npx playwright test qa/tests/works/shop/components-filter-bar.works.spec.ts --project=works-shop --reporter=line (13 s)
Running 6 tests using 1 worker
[1/6] [works-shop] › qa\tests\works\shop\components-filter-bar.works.spec.ts:91:7 › filter bar › search narrows to the API answer; clearing restores the whole list
[2/6] [works-shop] › qa\tests\works\shop\components-filter-bar.works.spec.ts:110:7 › filter bar › category, condition, price and sort each send their parameter and show the API answer
[3/6] [works-shop] › qa\tests\works\shop\components-filter-bar.works.spec.ts:147:7 › filter bar › the URL holds the filters: reload, back and forward, a fresh open
[4/6] [works-shop] › qa\tests\works\shop\components-filter-bar.works.spec.ts:171:7 › filter bar › a bad price is refused before any request; Escape and a click outside change nothing
[5/6] [works-shop] › qa\tests\works\shop\components-filter-bar.works.spec.ts:202:7 › filter bar › Clear all empties the filters and keeps the search
[6/6] [works-shop] › qa\tests\works\shop\components-filter-bar.works.spec.ts:213:7 › filter bar › keyboard: search, then the pills; Enter opens, arrows choose, Enter applies, focus returns
  6 passed (11.9s)
```

## PASS: 6 stable (3 runs)

```
baselines: 42 files in design/baselines/redesign/shop/components-filter-bar.visual.spec.ts
run 1: PASS in 25 s (12 passed (23.1s))
run 2: PASS in 15 s (12 passed (12.8s))
run 3: PASS in 15 s (12 passed (12.7s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (318 s)
[243/255] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input search states @shop/elements/text-input
[244/255] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input area states @shop/elements/text-input
[245/255] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:33:5 › text-input password toggle states and shown @shop/elements/text-input
[246/255] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:46:5 › text-input search clear states @shop/elements/text-input
[247/255] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:25:5 › tooltip harness @shop/elements/tooltip
[248/255] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:70:5 › tooltip icon button states @shop/elements/tooltip
[249/255] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip info trigger states @shop/elements/tooltip
[250/255] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip text trigger states @shop/elements/tooltip
[251/255] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @shop/theming/iconography
[252/255] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @shop/theming/imagery
[253/255] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[254/255] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[255/255] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
  4 skipped
  251 passed (5.3m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (10 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (42 s)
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
(node:34280) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793549124699 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
