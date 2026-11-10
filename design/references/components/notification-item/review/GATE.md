# Gate: components/notification-item

2026-11-10T07:55:36.729Z, at 14f8fe3 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-dribbble-notification-cells.png, ref-02-dribbble-day55-list.png
```

## PASS: 2 cited

```
client/shop/components/notification-item/notification-item.css
client/shop/components/notification-item/notification-item.tsx
client/shop/harness/components/notification-item.tsx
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
npx playwright test qa/tests/works/shop/components-notification-item.works.spec.ts --project=works-shop --reporter=line (14 s)
Running 2 tests using 1 worker
[1/2] [works-shop] › qa\tests\works\shop\components-notification-item.works.spec.ts:32:7 › notification item › the list is the real feed; Mark as read, Mark all as read and opening a row write readAt
[2/2] [works-shop] › qa\tests\works\shop\components-notification-item.works.spec.ts:69:7 › notification item › failures as written: offline changes nothing; signed out is a failed state; nobody sees another person's rows
  2 passed (12.8s)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/components-notification-item.visual.spec.ts
run 1: PASS in 6 s (3 passed (4.8s))
run 2: PASS in 6 s (3 passed (4.5s))
run 3: PASS in 6 s (3 passed (4.3s))
```

## PASS: 7 suite

```
shared batch run at 14f8fe31 (suite-shop-14f8fe31.json):
npx playwright test --project=visual-shop --update-snapshots=none --reporter=line --workers=3 --retries=1 (701 s)
Running 708 tests using 3 workers
  4 skipped
  704 passed (11.7m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (8 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (42 s)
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
