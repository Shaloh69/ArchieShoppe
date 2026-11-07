# Gate: pages/admin-refund-id

2026-11-07T21:15:00.613Z, at d950586 + uncommitted changes. Verdict: **PASS**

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
npx playwright test qa/tests/works/admin/pages-refund-id.works.spec.ts --project=works-admin --reporter=line (21 s)
Running 4 tests using 1 worker
[1/4] [works-admin] › qa\tests\works\admin\pages-refund-id.works.spec.ts:49:5 › a returned item: real photos, the amounts and history from the API; Approve credits the buyer once
[2/4] [works-admin] › qa\tests\works\admin\pages-refund-id.works.spec.ts:85:5 › Deny needs a reason; with one the sale settles and the seller is paid once
[3/4] [works-admin] › qa\tests\works\admin\pages-refund-id.works.spec.ts:112:5 › waiting for the return shows the API deadline; once expired the page is read-only
[4/4] [works-admin] › qa\tests\works\admin\pages-refund-id.works.spec.ts:141:5 › an unknown refund is not found; without an admin session the page is not reachable
  4 passed (18.8s)
```

## PASS: 6 stable (3 runs)

```
baselines: 54 files in design/baselines/redesign/admin/pages-refund-id.visual.spec.ts
run 1: PASS in 61 s (27 passed (59.3s))
run 2: PASS in 43 s (27 passed (40.8s))
run 3: PASS in 43 s (27 passed (40.9s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-admin --project=rd-admin-390 --project=rd-admin-768 --project=rd-admin-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (114 s)
[43/56] [rd-admin-768] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:111:7 › refund review: not-found @pages/admin-refund-id
[44/56] [rd-admin-768] › qa\tests\visual\redesign\admin\pages-refund-id.visual.spec.ts:118:5 › refund review: the deny dialog @pages/admin-refund-id
[45/56] [rd-admin-1440] › qa\tests\visual\redesign\admin\components-event-timeline.visual.spec.ts:16:5 › event timeline harness @components/event-timeline
[46/56] [rd-admin-1440] › qa\tests\visual\redesign\admin\components-photo-compare.visual.spec.ts:24:5 › photo compare slider handle and thumbnail states @components/photo-compare
[47/56] [rd-admin-1440] › qa\tests\visual\redesign\admin\components-photo-compare.visual.spec.ts:19:5 › photo compare harness @components/photo-compare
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
npx tsc --noEmit -p . (7 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (35 s)
├ ○ /monitor                             10.2 kB         419 kB
├ ○ /overview                            4.37 kB         435 kB
├ ○ /refunds                             3.28 kB         435 kB
├ ƒ /refunds/[id]                          295 B         163 kB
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
```
