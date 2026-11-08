# Gate: pages/admin-openings

2026-11-08T04:05:24.583Z, at ec81687 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/admin/app/(workspace)/openings/page.tsx
client/admin/components/openings-admin/openings-admin.css
client/admin/components/openings-admin/openings-admin.tsx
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
npx playwright test qa/tests/works/admin/pages-openings.works.spec.ts --project=works-admin --reporter=line (14 s)
Running 2 tests using 1 worker
[1/2] [works-admin] › qa\tests\works\admin\pages-openings.works.spec.ts:15:5 › list, play the recording, review closed or left open (with the penalty)
[2/2] [works-admin] › qa\tests\works\admin\pages-openings.works.spec.ts:66:5 › without an admin session the page is not reachable
  2 passed (7.3s)
```

## PASS: 6 stable (3 runs)

```
baselines: 42 files in design/baselines/redesign/admin/pages-openings.visual.spec.ts
run 1: PASS in 35 s (21 passed (33.6s))
run 2: PASS in 35 s (21 passed (33.0s))
run 3: PASS in 49 s (21 passed (47.4s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-admin --project=rd-admin-390 --project=rd-admin-768 --project=rd-admin-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (274 s)
[109/119] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:103:7 › refund review: expired @pages/admin-refund-id
[110/119] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:111:7 › refund review: loading @pages/admin-refund-id
[111/119] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:111:7 › refund review: error @pages/admin-refund-id
[112/119] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:111:7 › refund review: not-found @pages/admin-refund-id
[113/119] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:118:5 › refund review: the deny dialog @pages/admin-refund-id
[114/119] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:61:7 › subscriptions: active @pages/admin-subscriptions
[115/119] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:61:7 › subscriptions: all @pages/admin-subscriptions
[116/119] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:61:7 › subscriptions: user @pages/admin-subscriptions
[117/119] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:61:7 › subscriptions: empty @pages/admin-subscriptions
[118/119] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:61:7 › subscriptions: loading @pages/admin-subscriptions
[119/119] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:61:7 › subscriptions: error @pages/admin-subscriptions
[120/119] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:67:5 › subscriptions: extend dialog @pages/admin-subscriptions
  1 flaky
    [visual-admin] › qa\tests\visual\admin-visual.spec.ts:76:9 › admin — authenticated routes › /users 
  118 passed (4.5m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (13 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (45 s)
├ ○ /settings                            4.35 kB         401 kB
├ ○ /subscriptions                        2.8 kB         163 kB
├ ○ /top-ups                             4.46 kB         462 kB
├ ○ /transactions                        10.6 kB         465 kB
└ ○ /users                               3.93 kB         458 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.24 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:26164) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/admin/hero.ts?id=1794110700157 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\admin\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
