# Gate: pages/admin-verification

2026-11-10T16:01:41.625Z, at b825597 + uncommitted changes. Verdict: **PASS**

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
npx playwright test qa/tests/works/admin/pages-verification.works.spec.ts --project=works-admin --reporter=line (20 s)
Running 2 tests using 1 worker
[1/2] [works-admin] › qa\tests\works\admin\pages-verification.works.spec.ts:16:5 › a student ID: listed with its photo; refuse with a reason; sent again; approve verifies once
[2/2] [works-admin] › qa\tests\works\admin\pages-verification.works.spec.ts:64:5 › a student is refused the queue and someone else's photo
  2 passed (17.7s)
```

## PASS: 6 stable (3 runs)

```
baselines: 54 files in design/baselines/redesign/admin/pages-verification.visual.spec.ts
run 1: PASS in 149 s (27 passed (2.4m))
run 2: PASS in 140 s (27 passed (2.2m))
run 3: PASS in 127 s (27 passed (2.1m))
```

## PASS: 7 suite

```
npx playwright test --project=visual-admin --project=rd-admin-390 --project=rd-admin-768 --project=rd-admin-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (1479 s)
[295/305] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:84:7 › users: error @pages/admin-users
[296/305] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:90:5 › users: deactivate dialog, reason missing @pages/admin-users
[297/305] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:99:5 › users: delete dialog @pages/admin-users
[298/305] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: to-check @pages/admin-verification
[299/305] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: approved @pages/admin-verification
[300/305] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: refused @pages/admin-verification
[301/305] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: empty @pages/admin-verification
[302/305] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: loading @pages/admin-verification
[303/305] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: error @pages/admin-verification
[304/305] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:65:5 › verification: photo no longer stored @pages/admin-verification
[305/305] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:71:5 › verification: approve dialog @pages/admin-verification
[306/305] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:78:5 › verification: refuse dialog error @pages/admin-verification
  1 flaky
    [rd-admin-390] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: refused @pages/admin-verification 
  304 passed (24.6m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (29 s)

npx tsc --noEmit -p . (12 s)
```

## PASS: 9 build

```
npx next build (87 s)
├ ○ /subscriptions                       6.51 kB         165 kB
├ ○ /top-ups                             4.73 kB         462 kB
├ ○ /transactions                        8.78 kB         465 kB
├ ○ /users                               10.9 kB         415 kB
└ ○ /verification                        5.39 kB         164 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.32 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:4520) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///C:/UniThrift/dev/client/admin/hero.ts?id=1794326454058 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to C:\UniThrift\dev\client\admin\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
