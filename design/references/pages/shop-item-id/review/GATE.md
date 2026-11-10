# Gate: pages/shop-item-id

2026-11-10T06:18:49.659Z, at 2acce48 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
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
npx playwright test qa/tests/works/shop/pages-item-id.works.spec.ts --project=works-shop --reporter=line (35 s)
Running 9 tests using 1 worker
[1/9] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:21:7 › item detail › shows the API's item; signed out the buy button goes to log in
[2/9] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:36:7 › item detail › E11.3: the gallery shows the listing photos in their order, and the buyer moves through them
[3/9] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:53:7 › item detail › an unknown id is the not-found state
[4/9] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:59:7 › item detail › a buyer without enough balance is sent to top up, and the plan says how much is missing
[5/9] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:69:7 › item detail › the seller sees 'This is your listing'
[6/9] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:77:7 › item detail › buying pays from the wallet, creates the order and lands on history
[7/9] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:98:7 › item detail › a purchase the API refuses is said inside the dialog and nothing is charged
[8/9] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:122:7 › item detail › saving writes the wishlist row
[9/9] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:136:7 › item detail › E5.3: a stocked listing says how many are left and buys a quantity
  9 passed (33.8s)
```

## PASS: 6 stable (3 runs)

```
baselines: 54 files in design/baselines/redesign/shop/pages-item-id.visual.spec.ts
run 1: PASS in 53 s (27 passed (50.8s))
run 2: PASS in 33 s (27 passed (31.2s))
run 3: PASS in 34 s (27 passed (32.4s))
```

## PASS: 7 suite

```
shared batch run at 2acce485 (suite-shop-2acce485.json):
npx playwright test --project=visual-shop --update-snapshots=none --reporter=line --workers=3 --retries=1 (729 s)
Running 705 tests using 3 workers
  4 skipped
  701 passed (12.1m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (11 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (40 s)
├ ○ /lockers                              4.8 kB         180 kB
├ ○ /messages                            8.65 kB         184 kB
├ ○ /penalties                           4.58 kB         184 kB
├ ○ /profile                             4.57 kB         179 kB
├ ○ /refunds/new                         6.31 kB         180 kB
├ ○ /sell                                5.18 kB         186 kB
├ ○ /wallet                              1.81 kB         193 kB
├ ○ /wallet/cashout                        139 B         103 kB
└ ○ /wallet/top-up                         139 B         103 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.39 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
