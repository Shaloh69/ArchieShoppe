# Gate: pages/admin-verification

2026-11-18T05:07:18.490Z, at 341b59d0 + uncommitted changes. Verdict: **PASS**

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
npx playwright test qa/tests/works/admin/pages-verification.works.spec.ts --project=works-admin --reporter=line (29 s)
Running 3 tests using 1 worker
[1/3] [works-admin] › qa\tests\works\admin\pages-verification.works.spec.ts:23:5 › a student ID: listed with its photo; refuse with a reason; sent again; approve verifies once
[2/3] [works-admin] › qa\tests\works\admin\pages-verification.works.spec.ts:75:5 › the desk: sidebar link, open from the queue, zoom and rotate, the next student opens after a decision
[3/3] [works-admin] › qa\tests\works\admin\pages-verification.works.spec.ts:117:5 › a student is refused the queue and someone else's photo
  3 passed (26.8s)
```

## PASS: 6 stable (3 runs)

```
baselines: 72 files in design/baselines/redesign/admin/pages-verification.visual.spec.ts
run 1: PASS in 92 s (36 passed (1.5m))
run 2: PASS in 98 s (36 passed (1.6m))
run 3: PASS in 102 s (36 passed (1.6m))
```

## PASS: 7 suite

```
npx playwright test --project=visual-admin --project=rd-admin-390 --project=rd-admin-768 --project=rd-admin-1440 --update-snapshots=none --reporter=line --workers=3 --retries=1 (976 s)
[373/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:90:5 › users: deactivate dialog, reason missing @pages/admin-users
[374/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:99:5 › users: delete dialog @pages/admin-users
[375/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:60:7 › verification: to-check @pages/admin-verification
[376/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:60:7 › verification: second-open @pages/admin-verification
[377/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:60:7 › verification: approved @pages/admin-verification
[378/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:60:7 › verification: refused @pages/admin-verification
[379/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:60:7 › verification: empty @pages/admin-verification
[380/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:60:7 › verification: loading @pages/admin-verification
[381/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:60:7 › verification: error @pages/admin-verification
[382/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:66:5 › verification: zoomed in @pages/admin-verification
[383/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:73:5 › verification: turned a quarter @pages/admin-verification
[384/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:81:5 › verification: photo no longer stored @pages/admin-verification
[385/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:87:5 › verification: approve dialog @pages/admin-verification
[386/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:94:5 › verification: refuse dialog error @pages/admin-verification
  386 passed (16.2m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (14 s)

npx tsc --noEmit -p . (7 s)
```

## PASS: 9 build

```
npx next build (52 s)
├ ○ /subscriptions                       6.23 kB         166 kB
├ ○ /top-ups                             4.73 kB         462 kB
├ ○ /transactions                        8.78 kB         466 kB
├ ○ /users                               10.6 kB         416 kB
└ ○ /verification                        6.54 kB         166 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.36 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:17664) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///E:/UniThrift/dev/client/admin/hero.ts?id=1794978405395 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to E:\UniThrift\dev\client\admin\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
