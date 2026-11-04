# Gate: components/cashout-form

2026-11-04T16:25:03.335Z, at ba8f029 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-dribbble-outpay-withdraw.png, ref-02-dribbble-funds-received.png
```

## PASS: 2 cited

```
client/shop/components/cashout-form/cashout-form.css
client/shop/components/cashout-form/cashout-form.tsx
client/shop/harness/components/cashout-form.tsx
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
npx playwright test qa/tests/works/shop/components-cashout-form.works.spec.ts --project=works-shop --reporter=line (17 s)
Running 6 tests using 1 worker
[1/6] [works-shop] › qa\tests\works\shop\components-cashout-form.works.spec.ts:78:7 › cash-out form › a valid request creates a real PENDING row and debits the wallet at once
[2/6] [works-shop] › qa\tests\works\shop\components-cashout-form.works.spec.ts:108:7 › cash-out form › each method card is selectable and sends its own method; "Cash out all" fills the balance and empties the wallet
[3/6] [works-shop] › qa\tests\works\shop\components-cashout-form.works.spec.ts:136:7 › cash-out form › bad entries are refused in the page, with the error summary, and nothing is sent
[4/6] [works-shop] › qa\tests\works\shop\components-cashout-form.works.spec.ts:181:7 › cash-out form › the API's own refusal and offline are shown as written and change nothing
[5/6] [works-shop] › qa\tests\works\shop\components-cashout-form.works.spec.ts:207:7 › cash-out form › under ₱100 there is nothing to cash out: the form says so and sends nothing
[6/6] [works-shop] › qa\tests\works\shop\components-cashout-form.works.spec.ts:218:7 › cash-out form › an admin approving keeps the debit; denying returns the amount, and only then
  6 passed (14.8s)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/components-cashout-form.visual.spec.ts
run 1: PASS in 8 s (3 passed (6.5s))
run 2: PASS in 8 s (3 passed (6.6s))
run 3: PASS in 8 s (3 passed (6.5s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (362 s)
[273/285] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input search states @elements/text-input
[274/285] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input area states @elements/text-input
[275/285] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:33:5 › text-input password toggle states and shown @elements/text-input
[276/285] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:46:5 › text-input search clear states @elements/text-input
[277/285] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:25:5 › tooltip harness @elements/tooltip
[278/285] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:70:5 › tooltip icon button states @elements/tooltip
[279/285] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip info trigger states @elements/tooltip
[280/285] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip text trigger states @elements/tooltip
[281/285] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[282/285] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[283/285] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[284/285] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[285/285] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  4 skipped
  281 passed (6.0m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (8 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (38 s)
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
(node:31596) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793809479983 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
