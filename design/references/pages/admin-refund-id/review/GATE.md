# Gate: pages/admin-refund-id

2026-11-13T16:30:10.746Z, at 15b575c1 + uncommitted changes. Verdict: **FAIL**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/admin/app/(workspace)/refunds/[id]/page.tsx
client/admin/components/refund-review/refund-review.css
client/admin/components/refund-review/refund-review.tsx
client/admin/harness/pages/admin-refund-id.tsx
client/admin/harness/registry.ts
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
npx playwright test qa/tests/works/admin/pages-refund-id.works.spec.ts --project=works-admin --reporter=line (82 s)
Running 5 tests using 1 worker
[1/5] [works-admin] › qa\tests\works\admin\pages-refund-id.works.spec.ts:49:5 › a returned item: real photos, the amounts and history from the API; Approve credits the buyer once
[2/5] [works-admin] › qa\tests\works\admin\pages-refund-id.works.spec.ts:85:5 › Deny needs a reason; with one the sale settles and the seller is paid once
[3/5] [works-admin] › qa\tests\works\admin\pages-refund-id.works.spec.ts:117:5 › waiting for the return shows the API deadline; once expired the page is read-only
[4/5] [works-admin] › qa\tests\works\admin\pages-refund-id.works.spec.ts:148:5 › what the buyer says: the reason, its kind, a photo and a playable video
[5/5] [works-admin] › qa\tests\works\admin\pages-refund-id.works.spec.ts:179:5 › an unknown refund is not found; without an admin session the page is not reachable
  5 passed (1.3m)
```

## PASS: 6 stable (3 runs)

```
baselines: 60 files in design/baselines/redesign/admin/pages-refund-id.visual.spec.ts
run 1: PASS in 193 s (30 passed (3.2m))
run 2: PASS in 191 s (30 passed (3.1m))
run 3: PASS in 158 s (30 passed (2.6m))
```

## FAIL: 7 suite

```
npx playwright test --project=visual-admin --project=rd-admin-390 --project=rd-admin-768 --project=rd-admin-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (1838 s)
[369/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:90:5 › users: deactivate dialog, reason missing @pages/admin-users
[370/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:99:5 › users: delete dialog @pages/admin-users
[371/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: to-check @pages/admin-verification
[372/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: approved @pages/admin-verification
[373/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: refused @pages/admin-verification
[374/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: empty @pages/admin-verification
[375/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: loading @pages/admin-verification
[376/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: error @pages/admin-verification
[377/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:65:5 › verification: photo no longer stored @pages/admin-verification
[378/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:71:5 › verification: approve dialog @pages/admin-verification
[379/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:78:5 › verification: refuse dialog error @pages/admin-verification
  2 failed
    [rd-admin-390] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:122:7 › refund review: loading @pages/admin-refund-id 
    [rd-admin-390] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:122:7 › refund review: error @pages/admin-refund-id 
  375 passed (30.6m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (39 s)

npx tsc --noEmit -p . (10 s)
```

## PASS: 9 build

```
npx next build (88 s)
├ ○ /subscriptions                       6.23 kB         166 kB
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
(node:11540) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///C:/UniThrift/dev/client/admin/hero.ts?id=1794587356316 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to C:\UniThrift\dev\client\admin\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
