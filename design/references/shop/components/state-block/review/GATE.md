# Gate: shop/components/state-block

2026-11-03T16:57:22.973Z, at 77f0df4 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-primer-blankslate-actions.png, ref-02-govuk-problem-with-service.png
```

## PASS: 2 cited

```
client/shop/components/state-block/state-block.css
client/shop/components/state-block/state-block.tsx
client/shop/harness/components/state-block.tsx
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
npx playwright test qa/tests/works/shop/components-state-block.works.spec.ts --project=works-shop --reporter=line (13 s)
Running 6 tests using 1 worker
[1/6] [works-shop] › qa\tests\works\shop\components-state-block.works.spec.ts:57:7 › state block › empty is the API's answer and its action is a real link
[2/6] [works-shop] › qa\tests\works\shop\components-state-block.works.spec.ts:70:7 › state block › an account with an order sees it and no block
[3/6] [works-shop] › qa\tests\works\shop\components-state-block.works.spec.ts:80:7 › state block › a failure is an error with the API's reason, never an empty list; Retry is busy, then reads the real answer
[4/6] [works-shop] › qa\tests\works\shop\components-state-block.works.spec.ts:113:7 › state block › offline is told apart from an error; Retry and the browser coming back recover
[5/6] [works-shop] › qa\tests\works\shop\components-state-block.works.spec.ts:134:7 › state block › keyboard: Tab reaches Retry, Enter retries, and a successful retry moves focus to the list heading
[6/6] [works-shop] › qa\tests\works\shop\components-state-block.works.spec.ts:149:7 › state block › a runtime message never shows outside the closed Details
  6 passed (10.6s)
```

## PASS: 6 stable (3 runs)

```
baselines: 9 files in design/baselines/redesign/shop/components-state-block.visual.spec.ts
run 1: PASS in 9 s (6 passed (7.4s))
run 2: PASS in 9 s (6 passed (6.8s))
run 3: PASS in 9 s (6 passed (7.0s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (371 s)
[264/276] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input search states @shop/elements/text-input
[265/276] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input area states @shop/elements/text-input
[266/276] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:33:5 › text-input password toggle states and shown @shop/elements/text-input
[267/276] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:46:5 › text-input search clear states @shop/elements/text-input
[268/276] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:25:5 › tooltip harness @shop/elements/tooltip
[269/276] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:70:5 › tooltip icon button states @shop/elements/tooltip
[270/276] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip info trigger states @shop/elements/tooltip
[271/276] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip text trigger states @shop/elements/tooltip
[272/276] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @shop/theming/iconography
[273/276] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @shop/theming/imagery
[274/276] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[275/276] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[276/276] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
  4 skipped
  272 passed (6.2m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (14 s)

npx tsc --noEmit -p . (5 s)
```

## PASS: 9 build

```
npx next build (40 s)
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
(node:21384) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793725017665 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
