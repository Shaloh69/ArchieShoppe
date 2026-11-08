# Gate: pages/shop-penalties

2026-11-08T09:48:02.320Z, at b369683 + uncommitted changes. Verdict: **PASS**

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
npx playwright test qa/tests/works/shop/pages-penalties.works.spec.ts --project=works-shop --reporter=line (13 s)
Running 4 tests using 1 worker
[1/4] [works-shop] › qa\tests\works\shop\pages-penalties.works.spec.ts:16:5 › signed out shows the log-in block
[2/4] [works-shop] › qa\tests\works\shop\pages-penalties.works.spec.ts:21:5 › an owed penalty is listed, the banner shows, Pay takes it from the wallet once; a short wallet is refused
[3/4] [works-shop] › qa\tests\works\shop\pages-penalties.works.spec.ts:51:5 › E6.2: Pay by GCash: the QR and amount, the proof sent, the row says it is being checked and the wallet button is gone; accepted, it is paid by GCash
[4/4] [works-shop] › qa\tests\works\shop\pages-penalties.works.spec.ts:77:5 › a held account: the hold block, asking for a review is recorded, buying is refused with the hold message
  4 passed (11.7s)
```

## PASS: 6 stable (3 runs)

```
baselines: 48 files in design/baselines/redesign/shop/pages-penalties.visual.spec.ts
run 1: PASS in 32 s (24 passed (30.4s))
run 2: PASS in 30 s (24 passed (27.8s))
run 3: PASS in 29 s (24 passed (27.2s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (888 s)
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
  677 passed (14.8m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (9 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (35 s)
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
