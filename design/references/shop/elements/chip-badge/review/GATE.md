# Gate: shop/elements/chip-badge

2026-10-31T03:45:24.900Z, at 9c4325e + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
6 refs: ref-01-m3-filter-chips-shopping.png, ref-02-m3-filter-chips-multi.png, ref-03-m3-filter-chips-scroll.png, ref-04-m3-badge-counts.png, ref-05-m3-badge-tab-end.png, ref-06-shadcn-badge-demo.png
```

## PASS: 2 cited

```
client/shop/components/chip/chip.css
client/shop/components/chip/chip.tsx
client/shop/harness/elements/chip-badge.tsx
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
npx playwright test qa/tests/works/shop/elements-chip-badge.works.spec.ts --project=works-shop --reporter=line (9 s)
Running 7 tests using 6 workers
[1/7] [works-shop] › qa\tests\works\shop\elements-chip-badge.works.spec.ts:62:5 › a chip draws 36 px and takes 44: pressed from 4 px above and below its edge
[2/7] [works-shop] › qa\tests\works\shop\elements-chip-badge.works.spec.ts:44:5 › chips are pressed buttons named by label and count, in a group named by its label
[3/7] [works-shop] › qa\tests\works\shop\elements-chip-badge.works.spec.ts:146:7 › real › category chips: each count is the DB's, a filter shows the DB's results, × goes back to all
[4/7] [works-shop] › qa\tests\works\shop\elements-chip-badge.works.spec.ts:103:5 › a badge: "99+" is heard as the real count, 0 draws nothing unless asked
[5/7] [works-shop] › qa\tests\works\shop\elements-chip-badge.works.spec.ts:80:5 › keyboard: Space and Enter press, the ring shows, a chip off the row's edge scrolls into view
[6/7] [works-shop] › qa\tests\works\shop\elements-chip-badge.works.spec.ts:119:5 › contrast: chip label 4.5:1 and edge 3:1 on each paper; pressed label and every badge 4.5:1
[7/7] [works-shop] › qa\tests\works\shop\elements-chip-badge.works.spec.ts:180:7 › real › saved count: the heart's badge follows the buyer's wishlist rows, removed and saved again
  7 passed (7.4s)
```

## PASS: 6 stable (3 runs)

```
baselines: 42 files in design/baselines/redesign/shop/elements-chip-badge.visual.spec.ts
run 1: PASS in 11 s (12 passed (10.0s))
run 2: PASS in 11 s (12 passed (9.4s))
run 3: PASS in 12 s (12 passed (10.5s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 (150 s)
[113/126] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:20:5 › text-input harness @shop/elements/text-input
[114/126] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input text states @shop/elements/text-input
[115/126] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input error states @shop/elements/text-input
[116/126] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input amount states @shop/elements/text-input
[117/126] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input password states @shop/elements/text-input
[118/126] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input search states @shop/elements/text-input
[119/126] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input area states @shop/elements/text-input
[120/126] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:33:5 › text-input password toggle states and shown @shop/elements/text-input
[121/126] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:46:5 › text-input search clear states @shop/elements/text-input
[122/126] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @shop/theming/iconography
[123/126] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @shop/theming/imagery
[124/126] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[125/126] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[126/126] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
  126 passed (2.5m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (8 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (41 s)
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
(node:28504) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793418299968 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
