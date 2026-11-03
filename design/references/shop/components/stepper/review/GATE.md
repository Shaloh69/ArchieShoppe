# Gate: shop/components/stepper

2026-11-03T16:46:18.817Z, at b5f3ad4 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-carbon-progress-horizontal.png, ref-02-uswds-step-indicator.png
```

## PASS: 2 cited

```
client/shop/components/stepper/stepper.css
client/shop/components/stepper/stepper.tsx
client/shop/harness/components/stepper.tsx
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
npx playwright test qa/tests/works/shop/components-stepper.works.spec.ts --project=works-shop --reporter=line (15 s)
Running 5 tests using 1 worker
[1/5] [works-shop] › qa\tests\works\shop\components-stepper.works.spec.ts:60:7 › stepper › moves on only when the step is valid, and says what is wrong
[2/5] [works-shop] › qa\tests\works\shop\components-stepper.works.spec.ts:100:7 › stepper › going back keeps the input; only a done step is a button
[3/5] [works-shop] › qa\tests\works\shop\components-stepper.works.spec.ts:130:7 › stepper › the API refuses: the reason is shown, the stepper stays on Review and nothing is created
[4/5] [works-shop] › qa\tests\works\shop\components-stepper.works.spec.ts:148:7 › stepper › submits for real: the item and its locker slot exist and the stepper finishes
[5/5] [works-shop] › qa\tests\works\shop\components-stepper.works.spec.ts:181:7 › stepper › keyboard and announcement: Tab reaches the done step, the current step is announced
  5 passed (12.4s)
```

## PASS: 6 stable (3 runs)

```
baselines: 18 files in design/baselines/redesign/shop/components-stepper.visual.spec.ts
run 1: PASS in 9 s (6 passed (7.1s))
run 2: PASS in 11 s (6 passed (9.0s))
run 3: PASS in 10 s (6 passed (7.1s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (443 s)
[263/270] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:46:5 › text-input search clear states @shop/elements/text-input
[264/270] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:25:5 › tooltip harness @shop/elements/tooltip
[265/270] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:70:5 › tooltip icon button states @shop/elements/tooltip
[266/270] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip info trigger states @shop/elements/tooltip
[267/270] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip text trigger states @shop/elements/tooltip
[268/270] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @shop/theming/iconography
[269/270] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @shop/theming/imagery
[270/270] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[271/270] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[272/270] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
  2 flaky
    [rd-shop-768] › qa\tests\visual\redesign\shop\components-modal.visual.spec.ts:19:5 › modal harness @shop/components/modal 
    [rd-shop-768] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:20:5 › text-input harness @shop/elements/text-input 
  4 skipped
  264 passed (7.3m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (19 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (47 s)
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
(node:27600) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793724348340 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
