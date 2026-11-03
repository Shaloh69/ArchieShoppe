# Gate: components/wallet-balance

2026-11-03T18:07:42.519Z, at cb3c3bd + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
3 refs: ref-01-dribbble-wallet-balance-a.png, ref-02-dribbble-financial-app.png, ref-03-dribbble-banking-home.png
```

## PASS: 2 cited

```
client/shop/components/wallet-balance/wallet-balance.css
client/shop/components/wallet-balance/wallet-balance.tsx
client/shop/harness/components/wallet-balance.tsx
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
npx playwright test qa/tests/works/shop/components-wallet-balance.works.spec.ts --project=works-shop --reporter=line (12 s)
Running 5 tests using 1 worker
[1/5] [works-shop] › qa\tests\works\shop\components-wallet-balance.works.spec.ts:61:7 › wallet balance › the figure is the API's number; a new account is ₱0.00 with Cash out off and its reason
[2/5] [works-shop] › qa\tests\works\shop\components-wallet-balance.works.spec.ts:83:7 › wallet balance › a waiting top-up is a row, not balance; approving it removes the row and raises the figure
[3/5] [works-shop] › qa\tests\works\shop\components-wallet-balance.works.spec.ts:112:7 › wallet balance › money on hold is read from orders: the figure drops by the price and a row shows it
[4/5] [works-shop] › qa\tests\works\shop\components-wallet-balance.works.spec.ts:129:7 › wallet balance › the actions go where they say
[5/5] [works-shop] › qa\tests\works\shop\components-wallet-balance.works.spec.ts:146:7 › wallet balance › a failed read is never ₱0: the state block with the API's reason, and Retry shows the real figure
  5 passed (10.9s)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/components-wallet-balance.visual.spec.ts
run 1: PASS in 6 s (3 passed (4.7s))
run 2: PASS in 6 s (3 passed (4.9s))
run 3: PASS in 7 s (3 passed (4.9s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (318 s)
[267/279] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input search states @elements/text-input
[268/279] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input area states @elements/text-input
[269/279] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:33:5 › text-input password toggle states and shown @elements/text-input
[270/279] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:46:5 › text-input search clear states @elements/text-input
[271/279] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:25:5 › tooltip harness @elements/tooltip
[272/279] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:70:5 › tooltip icon button states @elements/tooltip
[273/279] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip info trigger states @elements/tooltip
[274/279] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip text trigger states @elements/tooltip
[275/279] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[276/279] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[277/279] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[278/279] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[279/279] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  4 skipped
  275 passed (5.3m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (8 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (37 s)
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
(node:24916) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793729239089 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
