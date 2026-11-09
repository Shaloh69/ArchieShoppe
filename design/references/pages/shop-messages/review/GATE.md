# Gate: pages/shop-messages

2026-11-09T16:08:44.789Z, at 91efa63 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/shop/app/(rebuilt)/messages/page.tsx
client/shop/components/shop-messages/shop-messages.css
client/shop/components/shop-messages/shop-messages.tsx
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
npx playwright test qa/tests/works/shop/pages-messages.works.spec.ts --project=works-shop --reporter=line (20 s)
Running 3 tests using 1 worker
[1/3] [works-shop] › qa\tests\works\shop\pages-messages.works.spec.ts:15:5 › signed out, then empty for a new account
[2/3] [works-shop] › qa\tests\works\shop\pages-messages.works.spec.ts:28:5 › Message seller opens one conversation; unread counts; reading marks it read
[3/3] [works-shop] › qa\tests\works\shop\pages-messages.works.spec.ts:84:5 › a phone shows one pane at a time, with a way back
  3 passed (18.7s)
```

## PASS: 6 stable (3 runs)

```
baselines: 48 files in design/baselines/redesign/shop/pages-messages.visual.spec.ts
run 1: PASS in 40 s (24 passed (37.9s))
run 2: PASS in 45 s (24 passed (42.9s))
run 3: PASS in 40 s (24 passed (38.8s))
```

## PASS: 7 suite

```
shared batch run at 91efa63b (suite-shop-91efa63b.json):
npx playwright test --project=visual-shop --update-snapshots=none --reporter=line --workers=3 --retries=1 (784 s)
Running 681 tests using 3 workers
  4 skipped
  677 passed (13.0m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (6 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (37 s)
├ ○ /lockers                              4.8 kB         180 kB
├ ○ /messages                            8.65 kB         184 kB
├ ○ /penalties                           4.46 kB         183 kB
├ ○ /profile                             4.57 kB         178 kB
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
