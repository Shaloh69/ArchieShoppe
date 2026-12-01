# Gate: pages/shop-seller

2026-11-18T05:41:17.417Z, at f214feb6 + uncommitted changes. Verdict: **FAIL**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/shop/app/(rebuilt)/seller/page.tsx
client/shop/components/shop-seller/shop-seller.css
client/shop/components/shop-seller/shop-seller.tsx
client/shop/harness/pages/shop-seller.tsx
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
npx playwright test qa/tests/works/shop/pages-seller.works.spec.ts --project=works-shop --reporter=line (14 s)
Running 2 tests using 1 worker
[1/2] [works-shop] › qa\tests\works\shop\pages-seller.works.spec.ts:15:5 › signed out shows the log-in block
[2/2] [works-shop] › qa\tests\works\shop\pages-seller.works.spec.ts:20:5 › a seller sees their sale, the payout waiting and their locker; a buyer sees none of it
  2 passed (11.4s)
```

## PASS: 6 stable (3 runs)

```
baselines: 66 files in design/baselines/redesign/shop/pages-seller.visual.spec.ts
run 1: PASS in 79 s (33 passed (1.3m))
run 2: PASS in 83 s (33 passed (1.3m))
run 3: PASS in 78 s (33 passed (1.3m))
```

## FAIL: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=3 --retries=1 (1173 s)
[785/792] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-empty-state-art.visual.spec.ts:9:5 › empty-state art harness @sprites/empty-state-art
[786/792] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:10:5 › icon set harness @sprites/icon-set
[787/792] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:17:5 › icon set copy cell states @sprites/icon-set
[788/792] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-mascot.visual.spec.ts:9:5 › mascot harness @sprites/mascot
[789/792] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-onboarding-art.visual.spec.ts:9:5 › onboarding art harness @sprites/onboarding-art
[790/792] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[791/792] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[792/792] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[793/792] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[794/792] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  2 failed
    [visual-shop] › qa\tests\visual\shop-visual.spec.ts:63:7 › shop — buyer routes › profile ───────
    [visual-shop] › qa\tests\visual\shop-visual.spec.ts:87:7 › shop — seller routes › listings ─────
  4 skipped
  786 passed (19.5m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (22 s)

npx tsc --noEmit -p . (6 s)
```

## PASS: 9 build

```
npx next build (56 s)
├ ○ /sell                                5.19 kB         187 kB
├ ○ /seller                              4.66 kB         179 kB
├ ○ /wallet                               5.4 kB         193 kB
├ ○ /wallet/cashout                        139 B         103 kB
└ ○ /wallet/top-up                         139 B         103 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)           2.4 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:25792) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///E:/UniThrift/dev/client/shop/hero.ts?id=1794980442587 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to E:\UniThrift\dev\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
