# Gate: pages/admin-penalties

2026-11-09T22:50:02.349Z, at e414767 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/admin/app/(workspace)/penalties/page.tsx
client/admin/components/penalties-admin/penalties-admin.css
client/admin/components/penalties-admin/penalties-admin.tsx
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
npx playwright test qa/tests/works/admin/pages-penalties.works.spec.ts --project=works-admin --reporter=line (19 s)
Running 3 tests using 1 worker
[1/3] [works-admin] › qa\tests\works\admin\pages-penalties.works.spec.ts:13:5 › issue, waive and lift a hold from the page; the DB follows
[2/3] [works-admin] › qa\tests\works\admin\pages-penalties.works.spec.ts:59:5 › without an admin session the page is not reachable
[3/3] [works-admin] › qa\tests\works\admin\pages-penalties.works.spec.ts:65:5 › a penalty shows what it is about: the item and the locker opening (admin and the user)
  3 passed (17.4s)
```

## PASS: 6 stable (3 runs)

```
baselines: 42 files in design/baselines/redesign/admin/pages-penalties.visual.spec.ts
run 1: PASS in 59 s (21 passed (57.9s))
run 2: PASS in 52 s (21 passed (50.7s))
run 3: PASS in 57 s (21 passed (55.7s))
```

## PASS: 7 suite

```
shared batch run at e4147676 (suite-admin-e4147676.json):
npx playwright test --project=visual-admin --update-snapshots=none --reporter=line --workers=3 --retries=1 (473 s)
Running 248 tests using 3 workers
  248 passed (7.8m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (11 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (41 s)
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
(node:9716) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/admin/hero.ts?id=1794264579390 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\admin\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
