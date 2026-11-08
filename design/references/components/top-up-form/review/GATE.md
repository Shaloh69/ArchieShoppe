# Gate: components/top-up-form

2026-11-08T09:13:03.422Z, at b369683 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-dribbble-simple-top-up.jpg, ref-02-govuk-confirmation-page.png
```

## PASS: 2 cited

```
client/shop/components/top-up-form/proof-form.tsx
client/shop/components/top-up-form/top-up-form.css
client/shop/components/top-up-form/top-up-form.tsx
client/shop/harness/components/top-up-form.tsx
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
npx playwright test qa/tests/works/shop/components-top-up-form.works.spec.ts --project=works-shop --reporter=line (14 s)
Running 5 tests using 1 worker
[1/5] [works-shop] › qa\tests\works\shop\components-top-up-form.works.spec.ts:69:7 › top-up form › a valid amount sends centavos and creates a real pending request; the balance does not move
[2/5] [works-shop] › qa\tests\works\shop\components-top-up-form.works.spec.ts:98:7 › top-up form › chips fill the field, the field's value is what is sent, and the limits come from payment-options
[3/5] [works-shop] › qa\tests\works\shop\components-top-up-form.works.spec.ts:119:7 › top-up form › bad entries are refused in the page, with the error summary, and nothing is sent
[4/5] [works-shop] › qa\tests\works\shop\components-top-up-form.works.spec.ts:144:7 › top-up form › the API's refusals are shown as written and create nothing: 409, 503, offline
[5/5] [works-shop] › qa\tests\works\shop\components-top-up-form.works.spec.ts:181:7 › top-up form › Copy puts the reference on the clipboard and announces it; only an admin's approval raises the balance, by the amount
  5 passed (12.4s)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/components-top-up-form.visual.spec.ts
run 1: PASS in 8 s (3 passed (6.0s))
run 2: PASS in 8 s (3 passed (6.1s))
run 3: PASS in 7 s (3 passed (5.9s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (886 s)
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
  677 passed (14.7m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (8 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (34 s)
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
