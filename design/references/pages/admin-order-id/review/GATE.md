# Gate: pages/admin-order-id

2026-11-12T19:18:33.291Z, at dd8d01ca. Verdict: **FAIL**

## FAIL: 1 references

```
reuses pages/admin-refund-id, which has no passing review/GATE.md
```

## PASS: 2 cited

```
client/admin/app/(workspace)/orders/[id]/page.tsx
client/admin/components/order-detail-admin/order-detail-admin.css
client/admin/components/order-detail-admin/order-detail-admin.tsx
```

## FAIL: 3 evidence

```
missing (npm run compare): review/current-390x844.png, review/current-768x1024.png, review/current-1440x900.png
```

## PASS: 4 tolerance

```
maxDiffPixelRatio 0.005
```

## PASS: 5 works

```
npx playwright test qa/tests/works/admin/pages-order-id.works.spec.ts --project=works-admin --reporter=line (23 s)
Running 2 tests using 1 worker
[1/2] [works-admin] › qa\tests\works\admin\pages-order-id.works.spec.ts:14:5 › an order opens from the list and shows everything, never a code
[2/2] [works-admin] › qa\tests\works\admin\pages-order-id.works.spec.ts:43:5 › an unknown order says so; no admin session never reaches it
  2 passed (21.4s)
```

## PASS: 6 stable (3 runs)

```
baselines: 30 files in design/baselines/redesign/admin/pages-order-id.visual.spec.ts
run 1: PASS in 39 s (15 passed (37.8s))
run 2: PASS in 43 s (15 passed (41.5s))
run 3: PASS in 43 s (15 passed (41.0s))
```

## FAIL: 7 suite

```
npx playwright test --project=visual-admin --project=rd-admin-390 --project=rd-admin-768 --project=rd-admin-1440 --update-snapshots=none --reporter=line --workers=3 --retries=1 (760 s)
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:84:7 › users: deleted @pages/admin-users 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:84:7 › users: loading @pages/admin-users 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:84:7 › users: error @pages/admin-users 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:90:5 › users: deactivate dialog, reason missing @pages/admin-users 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:99:5 › users: delete dialog @pages/admin-users 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: to-check @pages/admin-verification 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: approved @pages/admin-verification 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: refused @pages/admin-verification 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: empty @pages/admin-verification 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: loading @pages/admin-verification 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: error @pages/admin-verification 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:65:5 › verification: photo no longer stored @pages/admin-verification 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:71:5 › verification: approve dialog @pages/admin-verification 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:78:5 › verification: refuse dialog error @pages/admin-verification 
  322 passed (12.6m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (13 s)

npx tsc --noEmit -p . (7 s)
```

## PASS: 9 build

```
npx next build (52 s)
├ ƒ /refunds/[id]                          336 B         171 kB
├ ○ /reports                             5.53 kB         531 kB
├ ○ /settings                            4.66 kB         402 kB
├ ○ /stock                               5.92 kB         169 kB
├ ○ /subscriptions                       6.23 kB         166 kB
├ ○ /top-ups                             4.73 kB         462 kB
├ ○ /transactions                        8.78 kB         466 kB
├ ○ /users                               10.6 kB         416 kB
└ ○ /verification                        5.11 kB         165 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.37 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
