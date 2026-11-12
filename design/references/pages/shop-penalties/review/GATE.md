# Gate: pages/shop-penalties

2026-11-12T17:26:36.593Z, at 1519eb3c. Verdict: **PASS**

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
npx playwright test qa/tests/works/shop/pages-penalties.works.spec.ts --project=works-shop --reporter=line (22 s)
Running 5 tests using 1 worker
[1/5] [works-shop] › qa\tests\works\shop\pages-penalties.works.spec.ts:16:5 › signed out shows the log-in block
[2/5] [works-shop] › qa\tests\works\shop\pages-penalties.works.spec.ts:21:5 › an owed penalty is listed, the banner shows, Pay takes it from the wallet once; a short wallet is refused
[3/5] [works-shop] › qa\tests\works\shop\pages-penalties.works.spec.ts:51:5 › E6.2: Pay by GCash: the QR and amount, the proof sent, the row says it is being checked and the wallet button is gone; accepted, it is paid by GCash
[4/5] [works-shop] › qa\tests\works\shop\pages-penalties.works.spec.ts:77:5 › a held account: the hold block, asking for a review is recorded, buying is refused with the hold message
[5/5] [works-shop] › qa\tests\works\shop\pages-penalties.works.spec.ts:99:5 › E11.17: dispute an owed penalty (validated, once), and read the admin's answer
  5 passed (20.6s)
```

## PASS: 6 stable (3 runs)

```
baselines: 66 files in design/baselines/redesign/shop/pages-penalties.visual.spec.ts
run 1: PASS in 50 s (33 passed (48.2s))
run 2: PASS in 52 s (33 passed (50.5s))
run 3: PASS in 53 s (33 passed (51.0s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=3 --retries=1 (764 s)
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
    [visual-shop] › qa\tests\visual\shop-visual.spec.ts:63:7 › shop — buyer routes › profile ───────
  4 skipped
  754 passed (12.7m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (7 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (30 s)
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
