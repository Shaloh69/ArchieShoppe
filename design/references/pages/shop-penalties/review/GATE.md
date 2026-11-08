# Gate: pages/shop-penalties

2026-11-08T01:08:18.251Z, at 3606d8a + uncommitted changes. Verdict: **FAIL**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/shop/app/(rebuilt)/penalties/page.tsx
client/shop/components/hold-banner/hold-banner.css
client/shop/components/hold-banner/hold-banner.tsx
client/shop/components/shop-penalties/shop-penalties.css
client/shop/components/shop-penalties/shop-penalties.tsx
client/shop/harness/pages/shop-penalties.tsx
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
npx playwright test qa/tests/works/shop/pages-penalties.works.spec.ts --project=works-shop --reporter=line (12 s)
Running 3 tests using 1 worker
[1/3] [works-shop] › qa\tests\works\shop\pages-penalties.works.spec.ts:16:5 › signed out shows the log-in block
[2/3] [works-shop] › qa\tests\works\shop\pages-penalties.works.spec.ts:21:5 › an owed penalty is listed, the banner shows, Pay takes it from the wallet once; a short wallet is refused
[3/3] [works-shop] › qa\tests\works\shop\pages-penalties.works.spec.ts:51:5 › a held account: the hold block, asking for a review is recorded, buying is refused with the hold message
  3 passed (10.5s)
```

## FAIL: 6 stable (3 runs)

```
baselines: 48 files in design/baselines/redesign/shop/pages-penalties.visual.spec.ts
run 1: FAIL in 53 s (1 failed;   23 passed (51.5s))
[4/24] [rd-shop-390] › qa\tests\visual\redesign\shop\pages-penalties.visual.spec.ts:71:7 › penalties error @pages/shop-penalties
    Error: expect(page).toHaveScreenshot(expected) failed
    design\screenshots\test-runs\pages-penalties.visual-penalties-loading-rd-shop-390\test-failed-1.png
    Error Context: design\screenshots\test-runs\pages-penalties.visual-penalties-loading-rd-shop-390\error-context.md
[17/24] [rd-shop-768] › qa\tests\visual\redesign\shop\pages-penalties.visual.spec.ts:71:7 › penalties error @pages/shop-penalties
[23/24] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-penalties.visual.spec.ts:71:7 › penalties error @pages/shop-penalties
  1 failed
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (860 s)
[636/648] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:43:7 › wallet activity loading @pages/shop-wallet
[637/648] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:52:7 › wallet topup tab @pages/shop-wallet
[638/648] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:52:7 › wallet cashout tab @pages/shop-wallet
[639/648] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-empty-state-art.visual.spec.ts:9:5 › empty-state art harness @sprites/empty-state-art
[640/648] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:10:5 › icon set harness @sprites/icon-set
[641/648] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:17:5 › icon set copy cell states @sprites/icon-set
[642/648] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-mascot.visual.spec.ts:9:5 › mascot harness @sprites/mascot
[643/648] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-onboarding-art.visual.spec.ts:9:5 › onboarding art harness @sprites/onboarding-art
[644/648] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[645/648] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[646/648] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[647/648] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[648/648] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  4 skipped
  644 passed (14.3m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (9 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (48 s)
├ ○ /refunds/new                         4.95 kB         177 kB
├ ○ /sell                                5.19 kB         182 kB
├ ○ /wallet                              1.81 kB         188 kB
├ ○ /wallet/cashout                        139 B         103 kB
└ ○ /wallet/top-up                         139 B         103 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.36 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:28376) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1794100067237 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
