# Gate: pages/admin-refund-id

2026-11-08T01:38:06.123Z, at b4e139d + uncommitted changes. Verdict: **PASS**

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
npx playwright test qa/tests/works/admin/pages-refund-id.works.spec.ts --project=works-admin --reporter=line (32 s)
Running 4 tests using 1 worker
[1/4] [works-admin] › qa\tests\works\admin\pages-refund-id.works.spec.ts:49:5 › a returned item: real photos, the amounts and history from the API; Approve credits the buyer once
[2/4] [works-admin] › qa\tests\works\admin\pages-refund-id.works.spec.ts:85:5 › Deny needs a reason; with one the sale settles and the seller is paid once
[3/4] [works-admin] › qa\tests\works\admin\pages-refund-id.works.spec.ts:117:5 › waiting for the return shows the API deadline; once expired the page is read-only
[4/4] [works-admin] › qa\tests\works\admin\pages-refund-id.works.spec.ts:146:5 › an unknown refund is not found; without an admin session the page is not reachable
  4 passed (30.0s)
```

## PASS: 6 stable (3 runs)

```
baselines: 54 files in design/baselines/redesign/admin/pages-refund-id.visual.spec.ts
run 1: PASS in 53 s (27 passed (51.2s))
run 2: PASS in 47 s (27 passed (45.2s))
run 3: PASS in 56 s (27 passed (44.9s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-admin --project=rd-admin-390 --project=rd-admin-768 --project=rd-admin-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (201 s)
[85/98] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:103:7 › refund review: no-photo @pages/admin-refund-id
[86/98] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:103:7 › refund review: denied @pages/admin-refund-id
[87/98] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:103:7 › refund review: expired @pages/admin-refund-id
[88/98] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:111:7 › refund review: loading @pages/admin-refund-id
[89/98] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:111:7 › refund review: error @pages/admin-refund-id
[90/98] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:111:7 › refund review: not-found @pages/admin-refund-id
[91/98] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:118:5 › refund review: the deny dialog @pages/admin-refund-id
[92/98] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:61:7 › subscriptions: active @pages/admin-subscriptions
[93/98] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:61:7 › subscriptions: all @pages/admin-subscriptions
[94/98] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:61:7 › subscriptions: user @pages/admin-subscriptions
[95/98] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:61:7 › subscriptions: empty @pages/admin-subscriptions
[96/98] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:61:7 › subscriptions: loading @pages/admin-subscriptions
[97/98] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:61:7 › subscriptions: error @pages/admin-subscriptions
[98/98] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:67:5 › subscriptions: extend dialog @pages/admin-subscriptions
  98 passed (3.3m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (10 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (40 s)
├ ○ /settings                            6.44 kB         400 kB
├ ○ /subscriptions                        2.8 kB         163 kB
├ ○ /top-ups                                4 kB         462 kB
├ ○ /transactions                        10.6 kB         465 kB
└ ○ /users                               6.01 kB         457 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.23 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:26540) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/admin/hero.ts?id=1794101862942 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\admin\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
