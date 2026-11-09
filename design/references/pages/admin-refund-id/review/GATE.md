# Gate: pages/admin-refund-id

2026-11-09T21:29:54.985Z, at 7e83826 + uncommitted changes. Verdict: **PASS**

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
npx playwright test qa/tests/works/admin/pages-refund-id.works.spec.ts --project=works-admin --reporter=line (31 s)
Running 5 tests using 1 worker
[1/5] [works-admin] › qa\tests\works\admin\pages-refund-id.works.spec.ts:49:5 › a returned item: real photos, the amounts and history from the API; Approve credits the buyer once
[2/5] [works-admin] › qa\tests\works\admin\pages-refund-id.works.spec.ts:85:5 › Deny needs a reason; with one the sale settles and the seller is paid once
[3/5] [works-admin] › qa\tests\works\admin\pages-refund-id.works.spec.ts:117:5 › waiting for the return shows the API deadline; once expired the page is read-only
[4/5] [works-admin] › qa\tests\works\admin\pages-refund-id.works.spec.ts:148:5 › what the buyer says: the reason, its kind, a photo and a playable video
[5/5] [works-admin] › qa\tests\works\admin\pages-refund-id.works.spec.ts:179:5 › an unknown refund is not found; without an admin session the page is not reachable
  5 passed (29.4s)
```

## PASS: 6 stable (3 runs)

```
baselines: 60 files in design/baselines/redesign/admin/pages-refund-id.visual.spec.ts
run 1: PASS in 67 s (30 passed (1.1m))
run 2: PASS in 75 s (30 passed (1.2m))
run 3: PASS in 80 s (30 passed (1.3m))
```

## PASS: 7 suite

```
shared batch run at 7e83826e (suite-admin-7e83826e.json):
npx playwright test --project=visual-admin --update-snapshots=none --reporter=line --workers=3 --retries=1 (527 s)
Running 248 tests using 3 workers
  248 passed (8.7m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (10 s)

npx tsc --noEmit -p . (5 s)
```

## PASS: 9 build

```
npx next build (48 s)
├ ○ /refunds                             4.26 kB         439 kB
├ ƒ /refunds/[id]                          325 B         170 kB
├ ○ /reports                             5.53 kB         531 kB
├ ○ /settings                            4.66 kB         401 kB
├ ○ /stock                               5.88 kB         168 kB
├ ○ /subscriptions                       2.82 kB         165 kB
├ ○ /top-ups                             4.73 kB         462 kB
├ ○ /transactions                        8.78 kB         465 kB
└ ○ /users                               7.31 kB         415 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)           2.3 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
