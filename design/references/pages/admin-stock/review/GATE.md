# Gate: pages/admin-stock

2026-11-08T07:22:24.723Z, at 8575205 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/admin/app/(workspace)/stock/page.tsx
client/admin/components/stock-admin/stock-admin.css
client/admin/components/stock-admin/stock-admin.tsx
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
npx playwright test qa/tests/works/admin/pages-stock.works.spec.ts --project=works-admin --reporter=line (11 s)
Running 2 tests using 1 worker
[1/2] [works-admin] › qa\tests\works\admin\pages-stock.works.spec.ts:13:5 › a real shortfall: listed with its openings, resolved with a penalty to the buyer
[2/2] [works-admin] › qa\tests\works\admin\pages-stock.works.spec.ts:54:5 › without an admin session the page is not reachable
  2 passed (9.2s)
```

## PASS: 6 stable (3 runs)

```
baselines: 36 files in design/baselines/redesign/admin/pages-stock.visual.spec.ts
run 1: PASS in 37 s (18 passed (35.5s))
run 2: PASS in 36 s (18 passed (33.8s))
run 3: PASS in 29 s (18 passed (27.2s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-admin --project=rd-admin-390 --project=rd-admin-768 --project=rd-admin-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (407 s)
[157/170] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:118:5 › refund review: the deny dialog @pages/admin-refund-id
[158/170] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-stock.visual.spec.ts:64:7 › stock: open @pages/admin-stock
[159/170] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-stock.visual.spec.ts:64:7 › stock: resolved @pages/admin-stock
[160/170] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-stock.visual.spec.ts:64:7 › stock: empty @pages/admin-stock
[161/170] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-stock.visual.spec.ts:64:7 › stock: loading @pages/admin-stock
[162/170] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-stock.visual.spec.ts:64:7 › stock: error @pages/admin-stock
[163/170] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-stock.visual.spec.ts:70:5 › stock: resolve dialog @pages/admin-stock
[164/170] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:61:7 › subscriptions: active @pages/admin-subscriptions
[165/170] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:61:7 › subscriptions: all @pages/admin-subscriptions
[166/170] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:61:7 › subscriptions: user @pages/admin-subscriptions
[167/170] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:61:7 › subscriptions: empty @pages/admin-subscriptions
[168/170] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:61:7 › subscriptions: loading @pages/admin-subscriptions
[169/170] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:61:7 › subscriptions: error @pages/admin-subscriptions
[170/170] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:67:5 › subscriptions: extend dialog @pages/admin-subscriptions
  170 passed (6.7m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (10 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (54 s)
├ ○ /refunds                             3.85 kB         435 kB
├ ƒ /refunds/[id]                          305 B         167 kB
├ ○ /reports                             5.37 kB         531 kB
├ ○ /settings                            4.49 kB         401 kB
├ ○ /stock                               5.86 kB         166 kB
├ ○ /subscriptions                        2.8 kB         163 kB
├ ○ /top-ups                             4.58 kB         462 kB
├ ○ /transactions                        10.8 kB         465 kB
└ ○ /users                               4.06 kB         458 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.25 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
