# Gate: pages/admin-verification

2026-11-10T13:28:35.482Z, at 788d4859 + uncommitted changes. Verdict: **FAIL**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/admin/app/(workspace)/verification/page.tsx
client/admin/components/verification-admin/verification-admin.css
client/admin/components/verification-admin/verification-admin.tsx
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
npx playwright test qa/tests/works/admin/pages-verification.works.spec.ts --project=works-admin --reporter=line (11 s)
Running 2 tests using 1 worker
[1/2] [works-admin] › qa\tests\works\admin\pages-verification.works.spec.ts:16:5 › a student ID: listed with its photo; refuse with a reason; sent again; approve verifies once
[2/2] [works-admin] › qa\tests\works\admin\pages-verification.works.spec.ts:64:5 › a student is refused the queue and someone else's photo
  2 passed (9.0s)
```

## PASS: 6 stable (3 runs)

```
baselines: 54 files in design/baselines/redesign/admin/pages-verification.visual.spec.ts
run 1: PASS in 76 s (27 passed (1.2m))
run 2: PASS in 78 s (27 passed (1.3m))
run 3: PASS in 81 s (27 passed (1.3m))
```

## FAIL: 7 suite

```
npx playwright test --project=visual-admin --project=rd-admin-390 --project=rd-admin-768 --project=rd-admin-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (781 s)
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
  269 passed (13.0m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (19 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (37 s)
├ ○ /subscriptions                       6.51 kB         165 kB
├ ○ /top-ups                             4.73 kB         462 kB
├ ○ /transactions                        8.78 kB         465 kB
├ ○ /users                               10.9 kB         415 kB
└ ○ /verification                        5.39 kB         164 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.33 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:127908) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///E:/UniThrift/dev/client/admin/hero.ts?id=1794317289632 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to E:\UniThrift\dev\client\admin\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
