# Gate: components/wallet-balance

2026-11-05T21:09:55.813Z, at 65f8dda + uncommitted changes. Verdict: **PASS**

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
npx playwright test qa/tests/works/shop/components-wallet-balance.works.spec.ts --project=works-shop --reporter=line (14 s)
Running 5 tests using 1 worker
[1/5] [works-shop] › qa\tests\works\shop\components-wallet-balance.works.spec.ts:61:7 › wallet balance › the figure is the API's number; a new account is ₱0.00 with Cash out off and its reason
[2/5] [works-shop] › qa\tests\works\shop\components-wallet-balance.works.spec.ts:83:7 › wallet balance › a waiting top-up is a row, not balance; approving it removes the row and raises the figure
[3/5] [works-shop] › qa\tests\works\shop\components-wallet-balance.works.spec.ts:112:7 › wallet balance › money on hold is read from orders: the figure drops by the price and a row shows it
[4/5] [works-shop] › qa\tests\works\shop\components-wallet-balance.works.spec.ts:129:7 › wallet balance › the actions go where they say
[5/5] [works-shop] › qa\tests\works\shop\components-wallet-balance.works.spec.ts:146:7 › wallet balance › a failed read is never ₱0: the state block with the API's reason, and Retry shows the real figure
  5 passed (12.7s)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/components-wallet-balance.visual.spec.ts
run 1: PASS in 6 s (3 passed (4.2s))
run 2: PASS in 6 s (3 passed (4.5s))
run 3: PASS in 6 s (3 passed (4.6s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (724 s)
[534/546] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:43:7 › wallet activity loading @pages/shop-wallet
[535/546] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:52:7 › wallet topup tab @pages/shop-wallet
[536/546] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:52:7 › wallet cashout tab @pages/shop-wallet
[537/546] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-empty-state-art.visual.spec.ts:9:5 › empty-state art harness @sprites/empty-state-art
[538/546] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:10:5 › icon set harness @sprites/icon-set
[539/546] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:17:5 › icon set copy cell states @sprites/icon-set
[540/546] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-mascot.visual.spec.ts:9:5 › mascot harness @sprites/mascot
[541/546] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-onboarding-art.visual.spec.ts:9:5 › onboarding art harness @sprites/onboarding-art
[542/546] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[543/546] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[544/546] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[545/546] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[546/546] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  4 skipped
  542 passed (12.0m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (9 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (57 s)
├ ○ /refunds/new                         8.67 kB         404 kB
├ ○ /sell                                3.87 kB         178 kB
├ ○ /wallet                               1.2 kB         185 kB
├ ○ /wallet/cashout                        139 B         103 kB
└ ○ /wallet/top-up                         139 B         103 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.43 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:14008) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793912954536 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
