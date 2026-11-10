# Gate: pages/admin-listing-id

2026-11-10T07:28:29.552Z, at 6d71b77 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/admin/app/(workspace)/listings/[id]/page.tsx
client/admin/components/listing-review/listing-review.css
client/admin/components/listing-review/listing-review.tsx
client/admin/harness/pages/admin-listing-id.tsx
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
npx playwright test qa/tests/works/admin/pages-listing-id.works.spec.ts --project=works-admin --reporter=line (31 s)
Running 5 tests using 1 worker
[1/5] [works-admin] › qa\tests\works\admin\pages-listing-id.works.spec.ts:21:5 › a draft: its own photos, the seller and history; Approve puts it on sale
[2/5] [works-admin] › qa\tests\works\admin\pages-listing-id.works.spec.ts:44:5 › the drop-off photo is the real locker capture
[3/5] [works-admin] › qa\tests\works\admin\pages-listing-id.works.spec.ts:56:5 › Reject needs a reason; with one the listing is removed, the seller told, the locker kept, no money moved
[4/5] [works-admin] › qa\tests\works\admin\pages-listing-id.works.spec.ts:81:5 › a listing with an open order shows no reject; an unknown id is not found
[5/5] [works-admin] › qa\tests\works\admin\pages-listing-id.works.spec.ts:95:5 › the Listings table opens the review from the title
  5 passed (29.5s)
```

## PASS: 6 stable (3 runs)

```
baselines: 60 files in design/baselines/redesign/admin/pages-listing-id.visual.spec.ts
run 1: PASS in 58 s (30 passed (56.6s))
run 2: PASS in 60 s (30 passed (59.0s))
run 3: PASS in 59 s (30 passed (57.1s))
```

## PASS: 7 suite

```
shared batch run at 6d71b774 (suite-admin-6d71b774.json):
npx playwright test --project=visual-admin --update-snapshots=none --reporter=line --workers=3 --retries=1 (463 s)
Running 278 tests using 3 workers
  278 passed (7.7m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (8 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (44 s)
├ ○ /stock                               4.29 kB         168 kB
├ ○ /subscriptions                       3.18 kB         165 kB
├ ○ /top-ups                             4.73 kB         462 kB
├ ○ /transactions                        8.78 kB         465 kB
└ ○ /users                               7.66 kB         416 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.32 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:27300) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/admin/hero.ts?id=1794295681475 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\admin\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
