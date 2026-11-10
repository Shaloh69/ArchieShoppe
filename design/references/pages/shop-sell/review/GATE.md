# Gate: pages/shop-sell

2026-11-10T06:14:32.688Z, at 2acce48 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/shop/app/(rebuilt)/sell/page.tsx
client/shop/components/shop-sell/sell-media.tsx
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
npx playwright test qa/tests/works/shop/pages-sell.works.spec.ts --project=works-shop --reporter=line (40 s)
Running 13 tests using 1 worker
[1/13] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:37:7 › sell › signed out shows the log-in gate
[2/13] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:43:7 › sell › a buyer account can become a seller
[3/13] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:52:7 › sell › empty details are refused with nothing sent; the plan step wants a plan
[4/13] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:68:7 › sell › the whole flow creates a DRAFT with a slot and the code shown, and charges the plan price
[5/13] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:93:7 › sell › a description under 10 characters is refused on the form with nothing sent (it used to reach the API as "Validation error")
[6/13] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:108:7 › sell › a field the API refuses is named on the form, not a bare "Validation error", and nothing is charged
[7/13] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:129:7 › sell › the Others category is offered and is what the created item is saved with
[8/13] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:149:7 › sell › a short wallet cannot pay and nothing is created
[9/13] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:161:7 › sell › an API refusal is said in the form and the step stays
[10/13] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:176:7 › sell › E2.3: list into a locker I already rent: nothing charged, then replace a sold listing in it (?locker= preselects)
[11/13] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:218:7 › sell › E11.3: under 3 photos or a non-photo is refused on the form, nothing sent
[12/13] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:243:7 › sell › E11.3: the chosen cover and the video reach the listing
[13/13] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:279:7 › sell › E5.3: listing several identical units
  13 passed (38.2s)
```

## PASS: 6 stable (3 runs)

```
baselines: 72 files in design/baselines/redesign/shop/pages-sell.visual.spec.ts
run 1: PASS in 59 s (36 passed (57.1s))
run 2: PASS in 58 s (36 passed (56.3s))
run 3: PASS in 59 s (36 passed (57.4s))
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
npx tsc --noEmit -p . (6 s)

npx tsc --noEmit -p . (6 s)
```

## PASS: 9 build

```
npx next build (41 s)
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
