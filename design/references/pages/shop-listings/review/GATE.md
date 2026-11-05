# Gate: pages/shop-listings

2026-11-05T21:41:20.725Z, at 0343b04 + uncommitted changes. Verdict: **FAIL**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/shop/app/(rebuilt)/listings/page.tsx
client/shop/components/shop-listings/shop-listings.css
client/shop/components/shop-listings/shop-listings.tsx
client/shop/harness/pages/shop-listings.tsx
```

## PASS: 3 evidence

```
all captures present
```

## PASS: 4 tolerance

```
maxDiffPixelRatio 0.005
```

## FAIL: 5 works

```
npx playwright test qa/tests/works/shop/pages-listings.works.spec.ts --project=works-shop --reporter=line (9 s)
      106 |
        at json (D:\Projects-Shem\Thesis\2026\ArchieShoppe\qa\tests\works\_works.ts:103:100)
        at Object.listItem (D:\Projects-Shem\Thesis\2026\ArchieShoppe\qa\tests\works\_works.ts:155:23)
        at D:\Projects-Shem\Thesis\2026\ArchieShoppe\qa\tests\works\shop\pages-listings.works.spec.ts:31:18
    attachment #1: screenshot (image/png) ──────────────────────────────────────────────────────────
    design\screenshots\test-runs\pages-listings.works-listi-d898d--draft-s-code-are-the-API-s-works-shop\test-failed-1.png
    ────────────────────────────────────────────────────────────────────────────────────────────────
    Error Context: design\screenshots\test-runs\pages-listings.works-listi-d898d--draft-s-code-are-the-API-s-works-shop\error-context.md
[4/6] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:45:7 › listings › Make live turns a DRAFT into ACTIVE
[5/6] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:55:7 › listings › Unlist asks first; then the item is REMOVED and its slot released
[6/6] [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:73:7 › listings › a status tab filters through the URL
  1 failed
    [works-shop] › qa\tests\works\shop\pages-listings.works.spec.ts:30:7 › listings › the list, tab counts and a draft's code are the API's 
  3 did not run
  2 passed (7.1s)
```

## PASS: 6 stable (3 runs)

```
baselines: 42 files in design/baselines/redesign/shop/pages-listings.visual.spec.ts
run 1: PASS in 29 s (21 passed (27.4s))
run 2: PASS in 29 s (21 passed (27.7s))
run 3: PASS in 31 s (21 passed (29.9s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (813 s)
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
  590 passed (13.5m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (9 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (39 s)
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
(node:28548) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793914855576 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
