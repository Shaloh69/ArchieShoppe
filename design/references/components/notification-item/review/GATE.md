# Gate: components/notification-item

2026-11-04T18:10:56.807Z, at 3bea8d6 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-dribbble-notification-cells.png, ref-02-dribbble-day55-list.png
```

## PASS: 2 cited

```
client/shop/harness/registry.ts
client/shop/components/notification-item/notification-item.css
client/shop/components/notification-item/notification-item.tsx
client/shop/harness/components/notification-item.tsx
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
npx playwright test qa/tests/works/shop/components-notification-item.works.spec.ts --project=works-shop --reporter=line (15 s)
Running 2 tests using 1 worker
[1/2] [works-shop] › qa\tests\works\shop\components-notification-item.works.spec.ts:32:7 › notification item › the list is the real feed; Mark as read, Mark all as read and opening a row write readAt
[2/2] [works-shop] › qa\tests\works\shop\components-notification-item.works.spec.ts:69:7 › notification item › failures as written: offline changes nothing; signed out is a failed state; nobody sees another person's rows
  2 passed (10.6s)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/components-notification-item.visual.spec.ts
run 1: PASS in 7 s (3 passed (5.5s))
run 2: PASS in 7 s (3 passed (5.3s))
run 3: PASS in 7 s (3 passed (5.2s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (435 s)
[285/297] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input search states @elements/text-input
[286/297] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input area states @elements/text-input
[287/297] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:33:5 › text-input password toggle states and shown @elements/text-input
[288/297] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:46:5 › text-input search clear states @elements/text-input
[289/297] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:25:5 › tooltip harness @elements/tooltip
[290/297] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:70:5 › tooltip icon button states @elements/tooltip
[291/297] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip info trigger states @elements/tooltip
[292/297] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip text trigger states @elements/tooltip
[293/297] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[294/297] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[295/297] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[296/297] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[297/297] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  4 skipped
  293 passed (7.2m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (18 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (59 s)
├ ○ /listings                            3.44 kB         453 kB
├ ○ /profile                             5.27 kB         420 kB
├ ○ /refunds/new                         8.13 kB         406 kB
├ ○ /sell                                8.64 kB         450 kB
└ ○ /wallet                              8.46 kB         493 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.18 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:32824) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793815819702 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
