# Gate: pages/shop-sell

2026-11-08T00:32:33.063Z, at 6a90f27 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/shop/app/(rebuilt)/sell/page.tsx
client/shop/components/shop-sell/shop-sell.css
client/shop/components/shop-sell/shop-sell.tsx
client/shop/harness/pages/shop-sell.tsx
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
npx playwright test qa/tests/works/shop/pages-sell.works.spec.ts --project=works-shop --reporter=line (29 s)
Running 10 tests using 1 worker
[1/10] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:25:7 › sell › signed out shows the log-in gate
[2/10] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:31:7 › sell › a buyer account can become a seller
[3/10] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:40:7 › sell › empty details are refused with nothing sent; the plan step wants a plan
[4/10] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:56:7 › sell › the whole flow creates a DRAFT with a slot and the code shown, and charges the plan price
[5/10] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:81:7 › sell › a description under 10 characters is refused on the form with nothing sent (it used to reach the API as "Validation error")
[6/10] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:96:7 › sell › a field the API refuses is named on the form, not a bare "Validation error", and nothing is charged
[7/10] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:117:7 › sell › the Others category is offered and is what the created item is saved with
[8/10] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:137:7 › sell › a short wallet cannot pay and nothing is created
[9/10] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:149:7 › sell › an API refusal is said in the form and the step stays
[10/10] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:164:7 › sell › E2.3: list into a locker I already rent: nothing charged, then replace a sold listing in it (?locker= preselects)
  10 passed (27.5s)
```

## PASS: 6 stable (3 runs)

```
baselines: 66 files in design/baselines/redesign/shop/pages-sell.visual.spec.ts
run 1: PASS in 48 s (33 passed (46.8s))
run 2: PASS in 40 s (33 passed (37.6s))
run 3: PASS in 41 s (33 passed (38.8s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (785 s)
[612/624] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:43:7 › wallet activity loading @pages/shop-wallet
[613/624] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:52:7 › wallet topup tab @pages/shop-wallet
[614/624] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:52:7 › wallet cashout tab @pages/shop-wallet
[615/624] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-empty-state-art.visual.spec.ts:9:5 › empty-state art harness @sprites/empty-state-art
[616/624] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:10:5 › icon set harness @sprites/icon-set
[617/624] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:17:5 › icon set copy cell states @sprites/icon-set
[618/624] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-mascot.visual.spec.ts:9:5 › mascot harness @sprites/mascot
[619/624] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-onboarding-art.visual.spec.ts:9:5 › onboarding art harness @sprites/onboarding-art
[620/624] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[621/624] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[622/624] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[623/624] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[624/624] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  4 skipped
  620 passed (13.1m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (15 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (38 s)
├ ○ /refunds/new                         4.95 kB         176 kB
├ ○ /sell                                3.17 kB         182 kB
├ ○ /wallet                                301 B         187 kB
├ ○ /wallet/cashout                        139 B         103 kB
└ ○ /wallet/top-up                         139 B         103 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.36 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:20272) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1794097928837 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
