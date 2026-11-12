# Gate: pages/admin-problem-reports

2026-11-12T16:21:38.136Z, at 3c534d29 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/admin/app/(workspace)/problem-reports/page.tsx
client/admin/components/problem-reports-admin/problem-reports-admin.css
client/admin/components/problem-reports-admin/problem-reports-admin.tsx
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
npx playwright test qa/tests/works/admin/pages-problem-reports.works.spec.ts --project=works-admin --reporter=line (14 s)
Running 3 tests using 1 worker
[1/3] [works-admin] › qa\tests\works\admin\pages-problem-reports.works.spec.ts:19:5 › a buyer's report on a held order: read it, refund the buyer and charge the seller
[2/3] [works-admin] › qa\tests\works\admin\pages-problem-reports.works.spec.ts:68:5 › a listing report: dismissed with a note, and another takes the listing down
[3/3] [works-admin] › qa\tests\works\admin\pages-problem-reports.works.spec.ts:103:5 › without an admin session the page is not reachable
  3 passed (12.7s)
```

## PASS: 6 stable (3 runs)

```
baselines: 42 files in design/baselines/redesign/admin/pages-problem-reports.visual.spec.ts
run 1: PASS in 40 s (21 passed (38.7s))
run 2: PASS in 41 s (21 passed (39.6s))
run 3: PASS in 43 s (21 passed (41.3s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-admin --project=rd-admin-390 --project=rd-admin-768 --project=rd-admin-1440 --update-snapshots=none --reporter=line --workers=3 --retries=1 (601 s)
[349/362] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:84:7 › users: deleted @pages/admin-users
[350/362] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:84:7 › users: loading @pages/admin-users
[351/362] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:84:7 › users: error @pages/admin-users
[352/362] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:90:5 › users: deactivate dialog, reason missing @pages/admin-users
[353/362] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:99:5 › users: delete dialog @pages/admin-users
[354/362] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: to-check @pages/admin-verification
[355/362] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: approved @pages/admin-verification
[356/362] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: refused @pages/admin-verification
[357/362] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: empty @pages/admin-verification
[358/362] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: loading @pages/admin-verification
[359/362] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: error @pages/admin-verification
[360/362] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:65:5 › verification: photo no longer stored @pages/admin-verification
[361/362] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:71:5 › verification: approve dialog @pages/admin-verification
[362/362] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:78:5 › verification: refuse dialog error @pages/admin-verification
  362 passed (10.0m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (11 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (32 s)
├ ○ /subscriptions                       2.83 kB         166 kB
├ ○ /top-ups                             4.73 kB         462 kB
├ ○ /transactions                        8.78 kB         466 kB
├ ○ /users                               10.6 kB         416 kB
└ ○ /verification                        5.11 kB         165 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.36 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:12012) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///E:/UniThrift/dev/client/admin/hero.ts?id=1794500476990 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to E:\UniThrift\dev\client\admin\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
