# Gate: pages/admin-refund-id

2026-11-18T03:33:02.622Z, at e88d231c + uncommitted changes. Verdict: **FAIL**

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
npx playwright test qa/tests/works/admin/pages-refund-id.works.spec.ts --project=works-admin --reporter=line (20 s)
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
  1 passed (18.5s)
```

## PASS: 6 stable (3 runs)

```
baselines: 60 files in design/baselines/redesign/admin/pages-refund-id.visual.spec.ts
run 1: PASS in 61 s (30 passed (59.3s))
run 2: PASS in 70 s (30 passed (1.1m))
run 3: PASS in 63 s (30 passed (1.0m))
```

## PASS: 7 suite

```
npx playwright test --project=visual-admin --project=rd-admin-390 --project=rd-admin-768 --project=rd-admin-1440 --update-snapshots=none --reporter=line --workers=3 --retries=1 (690 s)
[384/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:60:7 › verification: empty @pages/admin-verification
[385/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:60:7 › verification: loading @pages/admin-verification
[386/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:60:7 › verification: error @pages/admin-verification
[387/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:66:5 › verification: zoomed in @pages/admin-verification
[388/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:73:5 › verification: turned a quarter @pages/admin-verification
[389/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:81:5 › verification: photo no longer stored @pages/admin-verification
[390/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:87:5 › verification: approve dialog @pages/admin-verification
[391/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:94:5 › verification: refuse dialog error @pages/admin-verification
  5 flaky
    [rd-admin-390] › qa\tests\visual\redesign\admin\pages-orders.visual.spec.ts:76:7 › orders: all @pages/admin-orders 
    [rd-admin-390] › qa\tests\visual\redesign\admin\pages-orders.visual.spec.ts:76:7 › orders: held-search @pages/admin-orders 
    [rd-admin-768] › qa\tests\visual\redesign\admin\pages-payment-proofs.visual.spec.ts:77:5 › payment proofs: reject dialog error @pages/admin-payment-proofs 
    [rd-admin-768] › qa\tests\visual\redesign\admin\pages-payment-proofs.visual.spec.ts:86:5 › payment proofs: QR dialog error @pages/admin-payment-proofs 
    [rd-admin-768] › qa\tests\visual\redesign\admin\pages-penalties.visual.spec.ts:69:7 › penalties: owed @pages/admin-penalties 
  381 passed (11.5m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (7 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (33 s)
├ ○ /subscriptions                       6.23 kB         166 kB
├ ○ /top-ups                             4.73 kB         462 kB
├ ○ /transactions                        8.78 kB         466 kB
├ ○ /users                               10.6 kB         416 kB
└ ○ /verification                        6.54 kB         166 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.37 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:4112) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///E:/UniThrift/dev/client/admin/hero.ts?id=1794972761611 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to E:\UniThrift\dev\client\admin\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
