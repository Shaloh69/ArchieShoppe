# Gate: pages/shop-item-id

2026-11-09T11:40:59.468Z, at 2b2ec684 + uncommitted changes. Verdict: **PASS**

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
npx playwright test qa/tests/works/shop/pages-item-id.works.spec.ts --project=works-shop --reporter=line (24 s)
Running 8 tests using 1 worker
[1/8] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:20:7 › item detail › shows the API's item; signed out the buy button goes to log in
[2/8] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:35:7 › item detail › an unknown id is the not-found state
[3/8] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:41:7 › item detail › a buyer without enough balance is sent to top up, and the plan says how much is missing
[4/8] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:51:7 › item detail › the seller sees 'This is your listing'
[5/8] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:59:7 › item detail › buying pays from the wallet, creates the order and lands on history
[6/8] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:80:7 › item detail › a purchase the API refuses is said inside the dialog and nothing is charged
[7/8] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:104:7 › item detail › saving writes the wishlist row
[8/8] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:118:7 › item detail › E5.3: a stocked listing says how many are left and buys a quantity
  8 passed (22.9s)
```

## PASS: 6 stable (3 runs)

```
baselines: 48 files in design/baselines/redesign/shop/pages-item-id.visual.spec.ts
run 1: PASS in 24 s (24 passed (22.3s))
run 2: PASS in 25 s (24 passed (23.0s))
run 3: PASS in 26 s (24 passed (24.5s))
```

## PASS: 7 suite

```
shared batch run at 2b2ec684 (suite-shop-2b2ec684.json):
npx playwright test --project=visual-shop --update-snapshots=none --reporter=line --workers=4 --retries=1 (543 s)
Running 681 tests using 4 workers
  4 skipped
  677 passed (9.0m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (5 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (30 s)
├ ○ /lockers                              4.8 kB         180 kB
├ ○ /messages                            8.65 kB         184 kB
├ ○ /penalties                           4.46 kB         183 kB
├ ○ /profile                             4.56 kB         178 kB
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
