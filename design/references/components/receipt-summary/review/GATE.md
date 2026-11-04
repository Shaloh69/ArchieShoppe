# Gate: components/receipt-summary

2026-11-04T16:48:49.446Z, at 6134714 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-dribbble-transaction-receipt.png, ref-02-dribbble-order-summary.png
```

## PASS: 2 cited

```
client/shop/components/receipt-summary/receipt-summary.css
client/shop/components/receipt-summary/receipt-summary.tsx
client/shop/harness/components/receipt-summary.tsx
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
npx playwright test qa/tests/works/shop/components-receipt-summary.works.spec.ts --project=works-shop --reporter=line (22 s)
Running 5 tests using 1 worker
[1/5] [works-shop] › qa\tests\works\shop\components-receipt-summary.works.spec.ts:36:7 › receipt summary › the order receipt shows the real total, split, pickup code and locker
[2/5] [works-shop] › qa\tests\works\shop\components-receipt-summary.works.spec.ts:64:7 › receipt summary › the seller's receipt never carries the pickup code and reads the item price as what they receive
[3/5] [works-shop] › qa\tests\works\shop\components-receipt-summary.works.spec.ts:83:7 › receipt summary › a stranger, an unknown id and offline are the failed state; Try again recovers
[4/5] [works-shop] › qa\tests\works\shop\components-receipt-summary.works.spec.ts:108:7 › receipt summary › the refund receipt follows a real refund through approval, and the wallet is whole again
[5/5] [works-shop] › qa\tests\works\shop\components-receipt-summary.works.spec.ts:142:7 › receipt summary › Print receipt prints once, and the print stylesheet shows only the receipt
  5 passed (20.7s)
(node:29732) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/components-receipt-summary.visual.spec.ts
run 1: PASS in 10 s (3 passed (7.9s))
run 2: PASS in 10 s (3 passed (8.2s))
run 3: PASS in 9 s (3 passed (7.6s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (348 s)
(Use `node --trace-warnings ...` to show where the warning was created)
(node:14916) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:28448) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:30556) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:10180) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:21540) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:2972) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:29716) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (8 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (39 s)
├ ○ /listings                            3.44 kB         453 kB
├ ○ /profile                             5.27 kB         420 kB
├ ○ /refunds/new                         8.13 kB         406 kB
├ ○ /sell                                8.64 kB         450 kB
└ ○ /wallet                              8.35 kB         492 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.17 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:5672) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793810904107 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
