# Gate: components/seller-banner

2026-11-05T00:51:35.503Z, at 3c62f9a + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-atlassian-section-message-discovery.png, ref-02-dribbble-upgrade-card.png
```

## PASS: 2 cited

```
client/shop/harness/registry.ts
client/shop/components/seller-banner/seller-banner.css
client/shop/components/seller-banner/seller-banner.tsx
client/shop/harness/components/seller-banner.tsx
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
npx playwright test qa/tests/works/shop/components-seller-banner.works.spec.ts --project=works-shop --reporter=line (19 s)
Running 5 tests using 1 worker
[1/5] [works-shop] › qa\tests\works\shop\components-seller-banner.works.spec.ts:44:7 › seller banner › a BUYER sees the invite with the fee and the cheapest locker from the API
[2/5] [works-shop] › qa\tests\works\shop\components-seller-banner.works.spec.ts:59:7 › seller banner › Start selling → Yes upgrades the real account: DB role SELLER, audit row, "You're a seller now"
[3/5] [works-shop] › qa\tests\works\shop\components-seller-banner.works.spec.ts:77:7 › seller banner › Cancel sends nothing; Not now and Close hide it for good and send nothing
[4/5] [works-shop] › qa\tests\works\shop\components-seller-banner.works.spec.ts:102:7 › seller banner › not shown to a SELLER or to a signed-out visitor
[5/5] [works-shop] › qa\tests\works\shop\components-seller-banner.works.spec.ts:112:7 › seller banner › the API's 400 shows its reason and changes nothing; offline shows the offline line; Try again completes
  5 passed (17.8s)
```

## PASS: 6 stable (3 runs)

```
baselines: 30 files in design/baselines/redesign/shop/components-seller-banner.visual.spec.ts
run 1: PASS in 13 s (9 passed (10.9s))
run 2: PASS in 13 s (9 passed (10.7s))
run 3: PASS in 12 s (9 passed (10.2s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (434 s)
[303/315] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input search states @elements/text-input
[304/315] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input area states @elements/text-input
[305/315] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:33:5 › text-input password toggle states and shown @elements/text-input
[306/315] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:46:5 › text-input search clear states @elements/text-input
[307/315] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:25:5 › tooltip harness @elements/tooltip
[308/315] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:70:5 › tooltip icon button states @elements/tooltip
[309/315] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip info trigger states @elements/tooltip
[310/315] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip text trigger states @elements/tooltip
[311/315] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[312/315] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[313/315] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[314/315] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[315/315] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  4 skipped
  311 passed (7.2m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (16 s)

npx tsc --noEmit -p . (5 s)
```

## PASS: 9 build

```
npx next build (58 s)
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
(node:22072) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793839860583 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
