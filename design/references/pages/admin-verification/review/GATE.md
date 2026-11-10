# Gate: pages/admin-verification

2026-11-10T13:07:56.811Z, at d10314d2 + uncommitted changes. Verdict: **FAIL**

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
npx playwright test qa/tests/works/admin/pages-verification.works.spec.ts --project=works-admin --reporter=line (18 s)
Running 2 tests using 1 worker
[1/2] [works-admin] › qa\tests\works\admin\pages-verification.works.spec.ts:16:5 › a student ID: listed with its photo; refuse with a reason; sent again; approve verifies once
[2/2] [works-admin] › qa\tests\works\admin\pages-verification.works.spec.ts:64:5 › a student is refused the queue and someone else's photo
  2 passed (16.3s)
```

## FAIL: 6 stable (3 runs)

```
baselines: 54 files in design/baselines/redesign/admin/pages-verification.visual.spec.ts
run 1: FAIL in 46 s (9 failed;   18 passed (43.4s))
[6/27] [rd-admin-390] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: error @pages/admin-verification
[9/27] [rd-admin-390] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:78:5 › verification: refuse dialog error @pages/admin-verification
[15/27] [rd-admin-768] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: error @pages/admin-verification
[18/27] [rd-admin-768] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:78:5 › verification: refuse dialog error @pages/admin-verification
    Error: page.goto: net::ERR_CONNECTION_REFUSED at http://127.0.0.1:31012/verification
    design\screenshots\test-runs\pages-verification.visual-verification-to-check-rd-admin-1440\test-failed-1.png
    Error Context: design\screenshots\test-runs\pages-verification.visual-verification-to-check-rd-admin-1440\error-context.md
    Error: page.goto: net::ERR_CONNECTION_REFUSED at http://127.0.0.1:31012/auth/login
    design\screenshots\test-runs\pages-verification.visual-verification-approved-rd-admin-1440\test-failed-1.png
    Error Context: design\screenshots\test-runs\pages-verification.visual-verification-approved-rd-admin-1440\error-context.md
    Error: page.goto: net::ERR_CONNECTION_REFUSED at http://127.0.0.1:31012/auth/login
    design\screenshots\test-runs\pages-verification.visual-verification-refused-rd-admin-1440\test-failed-1.png
    Error Context: design\screenshots\test-runs\pages-verification.visual-verification-refused-rd-admin-1440\error-context.md
[24/27] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: error @pages/admin-verification
    Error: page.goto: net::ERR_CONNECTION_REFUSED at http://127.0.0.1:31012/auth/login
    design\screenshots\test-runs\pages-verification.visual-verification-empty-rd-admin-1440\test-failed-1.png
    Error Context: design\screenshots\test-runs\pages-verification.visual-verification-empty-rd-admin-1440\error-context.md
    Error: page.goto: net::ERR_CONNECTION_REFUSED at http://127.0.0.1:31012/auth/login
    design\screenshots\test-runs\pages-verification.visual-verification-loading-rd-admin-1440\test-failed-1.png
    Error Context: design\screenshots\test-runs\pages-verification.visual-verification-loading-rd-admin-1440\error-context.md
  6) [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: error @pages/admin-verification 
    Error: page.goto: net::ERR_CONNECTION_REFUSED at http://127.0.0.1:31012/auth/login
    design\screenshots\test-runs\pages-verification.visual-verification-error-rd-admin-1440\test-failed-1.png
    Error Context: design\screenshots\test-runs\pages-verification.visual-verification-error-rd-admin-1440\error-context.md
[27/27] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:78:5 › verification: refuse dialog error @pages/admin-verification
    Error: page.goto: net::ERR_CONNECTION_REFUSED at http://127.0.0.1:31012/auth/login
    design\screenshots\test-runs\pages-verification.visual--26101-tion-photo-no-longer-stored-rd-admin-1440\test-failed-1.png
    Error Context: design\screenshots\test-runs\pages-verification.visual--26101-tion-photo-no-longer-stored-rd-admin-1440\error-context.md
    Error: page.goto: net::ERR_CONNECTION_REFUSED at http://127.0.0.1:31012/auth/login
    design\screenshots\test-runs\pages-verification.visual-verification-approve-dialog-rd-admin-1440\test-failed-1.png
```

## FAIL: 7 suite

```
shared batch run at d10314d2 (suite-admin-d10314d2.json):
npx playwright test --project=visual-admin --update-snapshots=none --reporter=line --workers=3 --retries=1 (581 s)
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
  64 passed (9.6m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (12 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (52 s)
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
(node:128460) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///E:/UniThrift/dev/client/admin/hero.ts?id=1794316046659 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to E:\UniThrift\dev\client\admin\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
