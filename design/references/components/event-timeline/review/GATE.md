# Gate: components/event-timeline

2026-11-07T21:09:32.422Z, at d950586 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/admin/components/event-timeline/event-timeline.tsx
client/admin/harness/components/event-timeline.tsx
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
npx playwright test qa/tests/works/admin/components-event-timeline.works.spec.ts --project=works-admin --reporter=line (4 s)
Running 1 test using 1 worker
[1/1] [works-admin] › qa\tests\works\admin\components-event-timeline.works.spec.ts:15:5 › each refund state draws its steps in order
  1 passed (2.4s)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/admin/components-event-timeline.visual.spec.ts
run 1: PASS in 6 s (3 passed (4.9s))
run 2: PASS in 7 s (3 passed (5.0s))
run 3: PASS in 7 s (3 passed (5.1s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-admin --project=rd-admin-390 --project=rd-admin-768 --project=rd-admin-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (116 s)
[43/56] [rd-admin-768] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:111:7 › refund review: not-found @pages/admin-refund-id
[44/56] [rd-admin-768] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:118:5 › refund review: the deny dialog @pages/admin-refund-id
[45/56] [rd-admin-1440] › qa\tests\visual\redesign\admin\components-event-timeline.visual.spec.ts:16:5 › event timeline harness @components/event-timeline
[46/56] [rd-admin-1440] › qa\tests\visual\redesign\admin\components-photo-compare.visual.spec.ts:19:5 › photo compare harness @components/photo-compare
[47/56] [rd-admin-1440] › qa\tests\visual\redesign\admin\components-photo-compare.visual.spec.ts:24:5 › photo compare slider handle and thumbnail states @components/photo-compare
[48/56] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:103:7 › refund review: returned @pages/admin-refund-id
[49/56] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:103:7 › refund review: waiting @pages/admin-refund-id
[50/56] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:103:7 › refund review: no-photo @pages/admin-refund-id
[51/56] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:103:7 › refund review: denied @pages/admin-refund-id
[52/56] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:103:7 › refund review: expired @pages/admin-refund-id
[53/56] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:111:7 › refund review: loading @pages/admin-refund-id
[54/56] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:111:7 › refund review: error @pages/admin-refund-id
[55/56] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:111:7 › refund review: not-found @pages/admin-refund-id
[56/56] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:118:5 › refund review: the deny dialog @pages/admin-refund-id
  56 passed (1.9m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (12 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (38 s)
├ ○ /reports                             7.21 kB         530 kB
├ ○ /settings                            6.32 kB         400 kB
├ ○ /top-ups                                4 kB         462 kB
├ ○ /transactions                        10.5 kB         465 kB
└ ○ /users                                5.9 kB         457 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.21 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:4960) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/admin/hero.ts?id=1794085748986 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\admin\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
