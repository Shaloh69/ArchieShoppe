# Gate: pages/admin-refund-id

2026-11-12T19:00:39.072Z, at 817147c5 + uncommitted changes. Verdict: **FAIL**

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

## FAIL: 5 works

```
npx playwright test qa/tests/works/admin/pages-refund-id.works.spec.ts --project=works-admin --reporter=line (26 s)
      115 | });
        at E:\UniThrift\dev\server\node_modules\@prisma\client\runtime\library.js:31:5146
        at E:\UniThrift\dev\server\node_modules\@prisma\client\runtime\library.js:31:5086
        at E:\UniThrift\dev\qa\tests\works\admin\pages-refund-id.works.spec.ts:112:19
    attachment #1: screenshot (image/png) ──────────────────────────────────────────────────────────
    design\screenshots\test-runs\pages-refund-id.works-Deny-add0c-and-the-seller-is-paid-once-works-admin\test-failed-1.png
    ────────────────────────────────────────────────────────────────────────────────────────────────
    Error Context: design\screenshots\test-runs\pages-refund-id.works-Deny-add0c-and-the-seller-is-paid-once-works-admin\error-context.md
[3/5] [works-admin] › qa\tests\works\admin\pages-refund-id.works.spec.ts:117:5 › waiting for the return shows the API deadline; once expired the page is read-only
[4/5] [works-admin] › qa\tests\works\admin\pages-refund-id.works.spec.ts:148:5 › what the buyer says: the reason, its kind, a photo and a playable video
[5/5] [works-admin] › qa\tests\works\admin\pages-refund-id.works.spec.ts:179:5 › an unknown refund is not found; without an admin session the page is not reachable
  1 failed
    [works-admin] › qa\tests\works\admin\pages-refund-id.works.spec.ts:85:5 › Deny needs a reason; with one the sale settles and the seller is paid once 
  3 did not run
  1 passed (24.4s)
```

## PASS: 6 stable (3 runs)

```
baselines: 60 files in design/baselines/redesign/admin/pages-refund-id.visual.spec.ts
run 1: PASS in 59 s (30 passed (57.3s))
run 2: PASS in 65 s (30 passed (1.1m))
run 3: PASS in 62 s (30 passed (1.0m))
```

## PASS: 7 suite

```
npx playwright test --project=visual-admin --project=rd-admin-390 --project=rd-admin-768 --project=rd-admin-1440 --update-snapshots=none --reporter=line --workers=3 --retries=1 (642 s)
[364/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:84:7 › users: deleted @pages/admin-users
[365/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:84:7 › users: loading @pages/admin-users
[366/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:84:7 › users: error @pages/admin-users
[367/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:90:5 › users: deactivate dialog, reason missing @pages/admin-users
[368/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:99:5 › users: delete dialog @pages/admin-users
[369/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: to-check @pages/admin-verification
[370/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: approved @pages/admin-verification
[371/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: refused @pages/admin-verification
[372/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: empty @pages/admin-verification
[373/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: loading @pages/admin-verification
[374/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: error @pages/admin-verification
[375/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:65:5 › verification: photo no longer stored @pages/admin-verification
[376/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:71:5 › verification: approve dialog @pages/admin-verification
[377/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:78:5 › verification: refuse dialog error @pages/admin-verification
  377 passed (10.7m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (11 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (32 s)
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
(node:59312) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///E:/UniThrift/dev/client/admin/hero.ts?id=1794510017811 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to E:\UniThrift\dev\client\admin\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
