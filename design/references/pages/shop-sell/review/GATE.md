# Gate: pages/shop-sell

2026-11-05T20:50:26.203Z, at 085b276 + uncommitted changes. Verdict: **PASS**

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
npx playwright test qa/tests/works/shop/pages-sell.works.spec.ts --project=works-shop --reporter=line (23 s)
Running 6 tests using 1 worker
[1/6] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:25:7 › sell › signed out shows the log-in gate
[2/6] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:31:7 › sell › a buyer account can become a seller
[3/6] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:40:7 › sell › empty details are refused with nothing sent; the plan step wants a plan
[4/6] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:56:7 › sell › the whole flow creates a DRAFT with a slot and the code shown, and charges the plan price
[5/6] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:81:7 › sell › a short wallet cannot pay and nothing is created
[6/6] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:93:7 › sell › an API refusal is said in the form and the step stays
  6 passed (21.7s)
```

## PASS: 6 stable (3 runs)

```
baselines: 54 files in design/baselines/redesign/shop/pages-sell.visual.spec.ts
run 1: PASS in 45 s (27 passed (42.2s))
run 2: PASS in 47 s (27 passed (44.3s))
run 3: PASS in 42 s (27 passed (39.6s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (722 s)
[500/507] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-empty-state-art.visual.spec.ts:9:5 › empty-state art harness @sprites/empty-state-art
[501/507] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:10:5 › icon set harness @sprites/icon-set
[502/507] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:17:5 › icon set copy cell states @sprites/icon-set
[503/507] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-mascot.visual.spec.ts:9:5 › mascot harness @sprites/mascot
[504/507] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-onboarding-art.visual.spec.ts:9:5 › onboarding art harness @sprites/onboarding-art
[505/507] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[506/507] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[507/507] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[508/507] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[509/507] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  2 flaky
    [rd-shop-768] › qa\tests\visual\redesign\shop\pages-sell.visual.spec.ts:43:5 › sell buyer gate @pages/shop-sell 
    [rd-shop-768] › qa\tests\visual\redesign\shop\pages-sell.visual.spec.ts:51:5 › sell details @pages/shop-sell 
  4 skipped
  501 passed (11.9m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (9 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (75 s)
├ ○ /refunds/new                         9.55 kB         405 kB
├ ○ /sell                                 9.7 kB         177 kB
├ ○ /wallet                              6.25 kB         492 kB
├ ○ /wallet/cashout                        139 B         103 kB
└ ○ /wallet/top-up                         139 B         103 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)           2.4 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:1940) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793911791433 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
