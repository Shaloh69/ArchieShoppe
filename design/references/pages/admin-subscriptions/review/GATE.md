# Gate: pages/admin-subscriptions

2026-11-07T23:39:53.940Z, at 3e9c869 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/admin/app/(workspace)/subscriptions/page.tsx
client/admin/components/subscriptions-admin/subscriptions-admin.css
client/admin/components/subscriptions-admin/subscriptions-admin.tsx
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
npx playwright test qa/tests/works/admin/pages-subscriptions.works.spec.ts --project=works-admin --reporter=line (18 s)
Running 2 tests using 1 worker
[1/2] [works-admin] › qa\tests\works\admin\pages-subscriptions.works.spec.ts:21:5 › a rental is listed and scoped to its user; extend adds free days; end follows the listing rule
[2/2] [works-admin] › qa\tests\works\admin\pages-subscriptions.works.spec.ts:74:5 › without an admin session the page is not reachable
  2 passed (16.2s)
```

## PASS: 6 stable (3 runs)

```
baselines: 42 files in design/baselines/redesign/admin/pages-subscriptions.visual.spec.ts
run 1: PASS in 47 s (21 passed (45.4s))
run 2: PASS in 41 s (21 passed (38.5s))
run 3: PASS in 40 s (21 passed (38.3s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-admin --project=rd-admin-390 --project=rd-admin-768 --project=rd-admin-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (163 s)
[64/77] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:103:7 › refund review: no-photo @pages/admin-refund-id
[65/77] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:103:7 › refund review: denied @pages/admin-refund-id
[66/77] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:103:7 › refund review: expired @pages/admin-refund-id
[67/77] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:111:7 › refund review: loading @pages/admin-refund-id
[68/77] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:111:7 › refund review: error @pages/admin-refund-id
[69/77] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:111:7 › refund review: not-found @pages/admin-refund-id
[70/77] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:118:5 › refund review: the deny dialog @pages/admin-refund-id
[71/77] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:61:7 › subscriptions: active @pages/admin-subscriptions
[72/77] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:61:7 › subscriptions: all @pages/admin-subscriptions
[73/77] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:61:7 › subscriptions: user @pages/admin-subscriptions
[74/77] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:61:7 › subscriptions: empty @pages/admin-subscriptions
[75/77] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:61:7 › subscriptions: loading @pages/admin-subscriptions
[76/77] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:61:7 › subscriptions: error @pages/admin-subscriptions
[77/77] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:67:5 › subscriptions: extend dialog @pages/admin-subscriptions
  77 passed (2.7m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (13 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (41 s)
├ ○ /settings                            6.37 kB         400 kB
├ ○ /subscriptions                        2.8 kB         162 kB
├ ○ /top-ups                                4 kB         462 kB
├ ○ /transactions                        10.5 kB         465 kB
└ ○ /users                               5.95 kB         457 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.21 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:22764) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/admin/hero.ts?id=1794094770151 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\admin\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
