# Gate: pages/admin-refund-id

2026-11-18T04:42:59.697Z, at 2386ffd0 + uncommitted changes. Verdict: **PASS**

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
npx playwright test qa/tests/works/admin/pages-refund-id.works.spec.ts --project=works-admin --reporter=line (34 s)
Running 5 tests using 1 worker
[1/5] [works-admin] › qa\tests\works\admin\pages-refund-id.works.spec.ts:49:5 › a returned item: real photos, the amounts and history from the API; Approve credits the buyer once
[2/5] [works-admin] › qa\tests\works\admin\pages-refund-id.works.spec.ts:85:5 › Deny needs a reason; with one the sale settles and the seller is paid once
[3/5] [works-admin] › qa\tests\works\admin\pages-refund-id.works.spec.ts:120:5 › waiting for the return shows the API deadline; once expired the page is read-only
[4/5] [works-admin] › qa\tests\works\admin\pages-refund-id.works.spec.ts:151:5 › what the buyer says: the reason, its kind, a photo and a playable video
[5/5] [works-admin] › qa\tests\works\admin\pages-refund-id.works.spec.ts:182:5 › an unknown refund is not found; without an admin session the page is not reachable
  5 passed (31.6s)
```

## PASS: 6 stable (3 runs)

```
baselines: 60 files in design/baselines/redesign/admin/pages-refund-id.visual.spec.ts
run 1: PASS in 58 s (30 passed (56.9s))
run 2: PASS in 58 s (30 passed (56.2s))
run 3: PASS in 59 s (30 passed (57.0s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-admin --project=rd-admin-390 --project=rd-admin-768 --project=rd-admin-1440 --update-snapshots=none --reporter=line --workers=3 --retries=1 (830 s)
[380/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:60:7 › verification: approved @pages/admin-verification
[381/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:60:7 › verification: refused @pages/admin-verification
[382/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:60:7 › verification: empty @pages/admin-verification
[383/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:60:7 › verification: loading @pages/admin-verification
[384/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:60:7 › verification: error @pages/admin-verification
[385/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:66:5 › verification: zoomed in @pages/admin-verification
[386/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:73:5 › verification: turned a quarter @pages/admin-verification
[387/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:81:5 › verification: photo no longer stored @pages/admin-verification
[388/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:87:5 › verification: approve dialog @pages/admin-verification
[389/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:94:5 › verification: refuse dialog error @pages/admin-verification
  3 flaky
    [rd-admin-390] › qa\tests\visual\redesign\admin\pages-order-id.visual.spec.ts:51:7 › order-id: error @pages/admin-order-id 
    [rd-admin-390] › qa\tests\visual\redesign\admin\pages-order-id.visual.spec.ts:51:7 › order-id: notfound @pages/admin-order-id 
    [rd-admin-390] › qa\tests\visual\redesign\admin\pages-orders.visual.spec.ts:76:7 › orders: all @pages/admin-orders 
  383 passed (13.8m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (15 s)

npx tsc --noEmit -p . (7 s)
```

## PASS: 9 build

```
npx next build (54 s)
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
(node:14960) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///E:/UniThrift/dev/client/admin/hero.ts?id=1794976944607 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to E:\UniThrift\dev\client\admin\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
