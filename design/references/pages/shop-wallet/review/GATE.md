# Gate: pages/shop-wallet

2026-11-12T18:20:45.707Z, at 17baab03. Verdict: **PASS**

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
npx playwright test qa/tests/works/shop/pages-wallet.works.spec.ts --project=works-shop --reporter=line (45 s)
Running 8 tests using 1 worker
[1/8] [works-shop] › qa\tests\works\shop\pages-wallet.works.spec.ts:19:7 › wallet › signed out shows the log-in gate
[2/8] [works-shop] › qa\tests\works\shop\pages-wallet.works.spec.ts:25:7 › wallet › the balance and the activity are the API's
[3/8] [works-shop] › qa\tests\works\shop\pages-wallet.works.spec.ts:38:7 › wallet › a top-up request is a pending row and the balance rises only when an admin approves
[4/8] [works-shop] › qa\tests\works\shop\pages-wallet.works.spec.ts:56:7 › wallet › E6.2: the receipt shows the QR; a GCash proof is checked, sent, and shown on its request; a rejected one says why and goes again
[5/8] [works-shop] › qa\tests\works\shop\pages-wallet.works.spec.ts:102:7 › wallet › a cash-out request is a row and lowers the balance
[6/8] [works-shop] › qa\tests\works\shop\pages-wallet.works.spec.ts:120:7 › wallet › the tab is the URL
[7/8] [works-shop] › qa\tests\works\shop\pages-wallet.works.spec.ts:131:7 › wallet › a rejected top-up and a denied cash-out say why on their rows
[8/8] [works-shop] › qa\tests\works\shop\pages-wallet.works.spec.ts:146:7 › wallet › E11.25: withdraw a waiting cash-out (the money returns once) and a waiting top-up
  8 passed (43.3s)
```

## PASS: 6 stable (3 runs)

```
baselines: 42 files in design/baselines/redesign/shop/pages-wallet.visual.spec.ts
run 1: PASS in 34 s (21 passed (32.6s))
run 2: PASS in 36 s (21 passed (34.0s))
run 3: PASS in 35 s (21 passed (33.6s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=3 --retries=1 (794 s)
[750/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:53:7 › wallet cashout tab @pages/shop-wallet
[751/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-empty-state-art.visual.spec.ts:9:5 › empty-state art harness @sprites/empty-state-art
[752/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:10:5 › icon set harness @sprites/icon-set
[753/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:17:5 › icon set copy cell states @sprites/icon-set
[754/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-mascot.visual.spec.ts:9:5 › mascot harness @sprites/mascot
[755/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-onboarding-art.visual.spec.ts:9:5 › onboarding art harness @sprites/onboarding-art
[756/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[757/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[758/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[759/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[760/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  1 flaky
    [visual-shop] › qa\tests\visual\shop-visual.spec.ts:109:7 › shop — demo history account routes › wallet 
  4 skipped
  754 passed (13.2m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (6 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (31 s)
├ ○ /lockers                              4.8 kB         181 kB
├ ○ /messages                            8.65 kB         184 kB
├ ○ /penalties                           5.06 kB         185 kB
├ ○ /profile                             5.62 kB         180 kB
├ ○ /refunds/new                         6.31 kB         180 kB
├ ○ /sell                                5.19 kB         186 kB
├ ○ /wallet                              3.43 kB         193 kB
├ ○ /wallet/cashout                        139 B         103 kB
└ ○ /wallet/top-up                         139 B         103 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)           2.4 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
