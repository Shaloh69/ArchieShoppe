# Gate: pages/shop-item-id

2026-11-05T18:48:17.114Z, at fea5505 + uncommitted changes. Verdict: **FAIL**

## FAIL: 1 references

```
NOTES.md "## Our states to design" is empty or missing
```

## PASS: 2 cited

```
client/shop/app/(rebuilt)/item/[id]/page.tsx
client/shop/components/shop-item/shop-item.css
client/shop/components/shop-item/shop-item.tsx
client/shop/harness/pages/shop-item-id.tsx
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
npx playwright test qa/tests/works/shop/pages-item-id.works.spec.ts --project=works-shop --reporter=line (22 s)
Running 7 tests using 1 worker
[1/7] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:20:7 › item detail › shows the API's item; signed out the buy button goes to log in
[2/7] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:35:7 › item detail › an unknown id is the not-found state
[3/7] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:41:7 › item detail › a buyer without enough balance is sent to top up, and the plan says how much is missing
[4/7] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:51:7 › item detail › the seller sees 'This is your listing'
[5/7] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:59:7 › item detail › buying pays from the wallet, creates the order and lands on history
[6/7] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:80:7 › item detail › a purchase the API refuses is said inside the dialog and nothing is charged
[7/7] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:104:7 › item detail › saving writes the wishlist row
  7 passed (20.9s)
```

## PASS: 6 stable (3 runs)

```
baselines: 42 files in design/baselines/redesign/shop/pages-item-id.visual.spec.ts
run 1: PASS in 20 s (21 passed (18.0s))
run 2: PASS in 20 s (21 passed (18.2s))
run 3: PASS in 19 s (21 passed (17.5s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (530 s)
[447/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-item-id.visual.spec.ts:34:5 › item not found @pages/shop-item-id
[448/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-item-id.visual.spec.ts:41:5 › item no reviews @pages/shop-item-id
[449/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-item-id.visual.spec.ts:50:5 › item more in category @pages/shop-item-id
[450/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-empty-state-art.visual.spec.ts:9:5 › empty-state art harness @sprites/empty-state-art
[451/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:10:5 › icon set harness @sprites/icon-set
[452/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:17:5 › icon set copy cell states @sprites/icon-set
[453/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-mascot.visual.spec.ts:9:5 › mascot harness @sprites/mascot
[454/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-onboarding-art.visual.spec.ts:9:5 › onboarding art harness @sprites/onboarding-art
[455/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[456/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[457/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[458/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[459/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  4 skipped
  455 passed (8.8m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (4 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (48 s)
├ ○ /refunds/new                         7.08 kB         405 kB
├ ○ /sell                                8.64 kB         450 kB
├ ○ /wallet                              8.47 kB         492 kB
├ ○ /wallet/cashout                        139 B         103 kB
└ ○ /wallet/top-up                         139 B         103 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.36 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:25700) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793904465860 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
