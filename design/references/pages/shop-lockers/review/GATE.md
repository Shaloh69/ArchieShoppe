# Gate: pages/shop-lockers

2026-11-07T23:07:49.036Z, at ed0c625 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/shop/app/(rebuilt)/lockers/page.tsx
client/shop/components/shop-lockers/shop-lockers.css
client/shop/components/shop-lockers/shop-lockers.tsx
client/shop/harness/pages/shop-lockers.tsx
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
npx playwright test qa/tests/works/shop/pages-lockers.works.spec.ts --project=works-shop --reporter=line (11 s)
Running 2 tests using 1 worker
[1/2] [works-shop] › qa\tests\works\shop\pages-lockers.works.spec.ts:22:5 › signed out shows the log-in block
[2/2] [works-shop] › qa\tests\works\shop\pages-lockers.works.spec.ts:28:5 › rent, renew and end a locker; the money and rows are the API's
  2 passed (8.9s)
```

## PASS: 6 stable (3 runs)

```
baselines: 36 files in design/baselines/redesign/shop/pages-lockers.visual.spec.ts
run 1: PASS in 42 s (18 passed (40.4s))
run 2: PASS in 26 s (18 passed (23.8s))
run 3: PASS in 26 s (18 passed (23.7s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (786 s)
[606/618] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:43:7 › wallet activity loading @pages/shop-wallet
[607/618] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:52:7 › wallet topup tab @pages/shop-wallet
[608/618] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:52:7 › wallet cashout tab @pages/shop-wallet
[609/618] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-empty-state-art.visual.spec.ts:9:5 › empty-state art harness @sprites/empty-state-art
[610/618] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:10:5 › icon set harness @sprites/icon-set
[611/618] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:17:5 › icon set copy cell states @sprites/icon-set
[612/618] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-mascot.visual.spec.ts:9:5 › mascot harness @sprites/mascot
[613/618] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-onboarding-art.visual.spec.ts:9:5 › onboarding art harness @sprites/onboarding-art
[614/618] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[615/618] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[616/618] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[617/618] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[618/618] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  4 skipped
  614 passed (13.1m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (9 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (36 s)
├ ƒ /item/[id]                           3.99 kB         183 kB
├ ○ /listings                            6.47 kB         179 kB
├ ○ /lockers                             9.07 kB         176 kB
├ ○ /profile                             4.57 kB         176 kB
├ ○ /refunds/new                         4.95 kB         176 kB
├ ○ /sell                                3.17 kB         181 kB
├ ○ /wallet                                301 B         187 kB
├ ○ /wallet/cashout                        139 B         103 kB
└ ○ /wallet/top-up                         139 B         103 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.36 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
