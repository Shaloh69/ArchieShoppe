# Gate: pages/shop-profile

2026-11-05T22:49:24.613Z, at a201969 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/shop/app/(rebuilt)/profile/page.tsx
client/shop/components/shop-profile/shop-profile.css
client/shop/components/shop-profile/shop-profile.tsx
client/shop/harness/pages/shop-profile.tsx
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
npx playwright test qa/tests/works/shop/pages-profile.works.spec.ts --project=works-shop --reporter=line (19 s)
Running 7 tests using 1 worker
[1/7] [works-shop] › qa\tests\works\shop\pages-profile.works.spec.ts:19:7 › profile › signed out shows the log-in gate
[2/7] [works-shop] › qa\tests\works\shop\pages-profile.works.spec.ts:24:7 › profile › shows the account the API returns
[3/7] [works-shop] › qa\tests\works\shop\pages-profile.works.spec.ts:34:7 › profile › a new name is saved and shown
[4/7] [works-shop] › qa\tests\works\shop\pages-profile.works.spec.ts:44:7 › profile › a short password is refused with nothing sent; a valid one changes the login
[5/7] [works-shop] › qa\tests\works\shop\pages-profile.works.spec.ts:60:7 › profile › a photo upload sets the avatar
[6/7] [works-shop] › qa\tests\works\shop\pages-profile.works.spec.ts:68:7 › profile › a buyer becomes a seller and the offer goes away
[7/7] [works-shop] › qa\tests\works\shop\pages-profile.works.spec.ts:78:7 › profile › Log out ends the session and lands on log in
  7 passed (17.7s)
```

## PASS: 6 stable (3 runs)

```
baselines: 24 files in design/baselines/redesign/shop/pages-profile.visual.spec.ts
run 1: PASS in 16 s (12 passed (14.7s))
run 2: PASS in 17 s (12 passed (15.3s))
run 3: PASS in 16 s (12 passed (14.3s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (730 s)
[582/594] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:43:7 › wallet activity loading @pages/shop-wallet
[583/594] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:52:7 › wallet topup tab @pages/shop-wallet
[584/594] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:52:7 › wallet cashout tab @pages/shop-wallet
[585/594] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-empty-state-art.visual.spec.ts:9:5 › empty-state art harness @sprites/empty-state-art
[586/594] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:10:5 › icon set harness @sprites/icon-set
[587/594] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:17:5 › icon set copy cell states @sprites/icon-set
[588/594] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-mascot.visual.spec.ts:9:5 › mascot harness @sprites/mascot
[589/594] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-onboarding-art.visual.spec.ts:9:5 › onboarding art harness @sprites/onboarding-art
[590/594] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[591/594] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[592/594] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[593/594] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[594/594] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  4 skipped
  590 passed (12.1m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (11 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (33 s)
├ ○ /refunds/new                         5.63 kB         176 kB
├ ○ /sell                                3.84 kB         180 kB
├ ○ /wallet                               1.2 kB         187 kB
├ ○ /wallet/cashout                        139 B         103 kB
└ ○ /wallet/top-up                         139 B         103 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.35 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:21684) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793918943576 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
