# Gate: motion/topup-success

2026-11-05T21:25:00.364Z, at 8c3d76b + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-dribbble-procreator-transfer-success-frames.png, ref-02-dribbble-coinly-wallet-coins-frames.png
```

## PASS: 2 cited

```
client/shop/components/topup-success/topup-success.css
client/shop/components/topup-success/topup-success.tsx
client/shop/harness/motion/topup-success.tsx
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
npx playwright test qa/tests/works/shop/motion-topup-success.works.spec.ts --project=works-shop --reporter=line (17 s)
Running 3 tests using 1 worker
[1/3] [works-shop] › qa\tests\works\shop\motion-topup-success.works.spec.ts:36:7 › top-up success › waiting, then approved by an admin: the real amount and the real new balance
[2/3] [works-shop] › qa\tests\works\shop\motion-topup-success.works.spec.ts:73:7 › top-up success › rejected by an admin: calm, the amount, the balance unchanged
[3/3] [works-shop] › qa\tests\works\shop\motion-topup-success.works.spec.ts:89:7 › top-up success › reduced motion: the approved card has no animation
  3 passed (15.6s)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/motion-topup-success.visual.spec.ts
run 1: PASS in 7 s (3 passed (5.3s))
run 2: PASS in 6 s (3 passed (4.6s))
run 3: PASS in 7 s (3 passed (5.3s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (767 s)
[567/579] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:43:7 › wallet activity loading @pages/shop-wallet
[568/579] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:52:7 › wallet topup tab @pages/shop-wallet
[569/579] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:52:7 › wallet cashout tab @pages/shop-wallet
[570/579] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-empty-state-art.visual.spec.ts:9:5 › empty-state art harness @sprites/empty-state-art
[571/579] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:10:5 › icon set harness @sprites/icon-set
[572/579] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:17:5 › icon set copy cell states @sprites/icon-set
[573/579] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-mascot.visual.spec.ts:9:5 › mascot harness @sprites/mascot
[574/579] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-onboarding-art.visual.spec.ts:9:5 › onboarding art harness @sprites/onboarding-art
[575/579] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[576/579] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[577/579] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[578/579] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[579/579] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  4 skipped
  575 passed (12.7m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (24 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (54 s)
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
(node:21756) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793913865891 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
