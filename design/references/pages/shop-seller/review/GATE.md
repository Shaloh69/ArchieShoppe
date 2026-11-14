# Gate: pages/shop-seller

2026-11-14T12:02:56.225Z, at 4f06fb7b + uncommitted changes. Verdict: **FAIL**

## FAIL: 1 references

```
"What we take" does not name the reused item pages/shop-penalties
reuses components/tabs, which has no passing review/GATE.md
"What we take" does not name the reused item elements/button
"What we take" does not name the reused item theming/palette
"What we take" does not name the reused item theming/typography
"What we take" does not name the reused item theming/spacing-radius-shadow
"What we take" does not name the reused item theming/iconography
NOTES.md "## Rebuilt, not restyled" is missing
```

## PASS: 2 cited

```
client/shop/app/(rebuilt)/seller/page.tsx
client/shop/components/shop-seller/shop-seller.css
client/shop/components/shop-seller/shop-seller.tsx
client/shop/harness/pages/shop-seller.tsx
client/shop/harness/registry.ts
```

## FAIL: 3 evidence

```
missing (npm run compare): review/current-390x844.png, review/current-768x1024.png, review/current-1440x900.png, review/before-390x844.png, review/before-after-390x844.png, review/before-768x1024.png, review/before-after-768x1024.png, review/before-1440x900.png, review/before-after-1440x900.png
```

## PASS: 4 tolerance

```
maxDiffPixelRatio 0.005
```

## PASS: 5 works

```
npx playwright test qa/tests/works/shop/pages-seller.works.spec.ts --project=works-shop --reporter=line (10 s)
Running 2 tests using 1 worker
[1/2] [works-shop] › qa\tests\works\shop\pages-seller.works.spec.ts:15:5 › signed out shows the log-in block
[2/2] [works-shop] › qa\tests\works\shop\pages-seller.works.spec.ts:20:5 › a seller sees their sale, the payout waiting and their locker; a buyer sees none of it
  2 passed (8.6s)
```

## PASS: 6 stable (3 runs)

```
baselines: 66 files in design/baselines/redesign/shop/pages-seller.visual.spec.ts
run 1: PASS in 50 s (33 passed (48.5s))
run 2: PASS in 52 s (33 passed (50.9s))
run 3: PASS in 55 s (33 passed (53.6s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=3 --retries=1 (858 s)
[780/792] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:43:7 › wallet activity loading @pages/shop-wallet
[781/792] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:53:7 › wallet topup tab @pages/shop-wallet
[782/792] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:53:7 › wallet cashout tab @pages/shop-wallet
[783/792] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-empty-state-art.visual.spec.ts:9:5 › empty-state art harness @sprites/empty-state-art
[784/792] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:10:5 › icon set harness @sprites/icon-set
[785/792] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:17:5 › icon set copy cell states @sprites/icon-set
[786/792] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-mascot.visual.spec.ts:9:5 › mascot harness @sprites/mascot
[787/792] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-onboarding-art.visual.spec.ts:9:5 › onboarding art harness @sprites/onboarding-art
[788/792] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[789/792] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[790/792] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[791/792] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[792/792] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  4 skipped
  788 passed (14.3m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (15 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (40 s)
├ ○ /sell                                5.19 kB         186 kB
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
(node:73644) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///E:/UniThrift/dev/client/shop/hero.ts?id=1794657751347 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to E:\UniThrift\dev\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
