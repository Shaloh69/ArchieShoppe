# Gate: pages/shop-wallet

2026-11-08T09:30:23.362Z, at b369683 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/shop/app/(rebuilt)/wallet/page.tsx
client/shop/components/shop-wallet/shop-wallet.css
client/shop/components/shop-wallet/shop-wallet.tsx
client/shop/harness/pages/shop-wallet.tsx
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
npx playwright test qa/tests/works/shop/pages-wallet.works.spec.ts --project=works-shop --reporter=line (24 s)
Running 6 tests using 1 worker
[1/6] [works-shop] › qa\tests\works\shop\pages-wallet.works.spec.ts:19:7 › wallet › signed out shows the log-in gate
[2/6] [works-shop] › qa\tests\works\shop\pages-wallet.works.spec.ts:25:7 › wallet › the balance and the activity are the API's
[3/6] [works-shop] › qa\tests\works\shop\pages-wallet.works.spec.ts:38:7 › wallet › a top-up request is a pending row and the balance rises only when an admin approves
[4/6] [works-shop] › qa\tests\works\shop\pages-wallet.works.spec.ts:56:7 › wallet › E6.2: the receipt shows the QR; a GCash proof is checked, sent, and shown on its request; a rejected one says why and goes again
[5/6] [works-shop] › qa\tests\works\shop\pages-wallet.works.spec.ts:102:7 › wallet › a cash-out request is a row and lowers the balance
[6/6] [works-shop] › qa\tests\works\shop\pages-wallet.works.spec.ts:120:7 › wallet › the tab is the URL
  6 passed (22.1s)
```

## PASS: 6 stable (3 runs)

```
baselines: 42 files in design/baselines/redesign/shop/pages-wallet.visual.spec.ts
run 1: PASS in 25 s (21 passed (23.6s))
run 2: PASS in 25 s (21 passed (23.4s))
run 3: PASS in 26 s (21 passed (24.7s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (873 s)
[669/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:43:7 › wallet activity loading @pages/shop-wallet
[670/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:52:7 › wallet topup tab @pages/shop-wallet
[671/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:52:7 › wallet cashout tab @pages/shop-wallet
[672/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-empty-state-art.visual.spec.ts:9:5 › empty-state art harness @sprites/empty-state-art
[673/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:10:5 › icon set harness @sprites/icon-set
[674/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:17:5 › icon set copy cell states @sprites/icon-set
[675/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-mascot.visual.spec.ts:9:5 › mascot harness @sprites/mascot
[676/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-onboarding-art.visual.spec.ts:9:5 › onboarding art harness @sprites/onboarding-art
[677/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[678/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[679/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[680/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[681/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  4 skipped
  677 passed (14.5m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (8 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (36 s)
├ ○ /lockers                              4.8 kB         180 kB
├ ○ /messages                             8.5 kB         183 kB
├ ○ /penalties                           4.46 kB         183 kB
├ ○ /profile                             4.57 kB         178 kB
├ ○ /refunds/new                         4.95 kB         179 kB
├ ○ /sell                                5.19 kB         185 kB
├ ○ /wallet                              1.81 kB         192 kB
├ ○ /wallet/cashout                        139 B         103 kB
└ ○ /wallet/top-up                         139 B         103 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.38 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
