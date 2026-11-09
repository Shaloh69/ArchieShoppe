# Gate: pages/admin-lockers

2026-11-09T19:23:29.435Z, at fa806c8 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/admin/app/(workspace)/lockers/loading.tsx
client/admin/app/(workspace)/lockers/page.tsx
client/admin/components/lockers-admin/lockers-admin.css
client/admin/components/lockers-admin/lockers-admin.tsx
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
npx playwright test qa/tests/works/admin/pages-lockers.works.spec.ts --project=works-admin --reporter=line (49 s)
Running 5 tests using 1 worker
[1/5] [works-admin] › qa\tests\works\admin\pages-lockers.works.spec.ts:52:5 › pick a locker, test its camera (frame + last test), assign a camera and set it back to Auto
[2/5] [works-admin] › qa\tests\works\admin\pages-lockers.works.spec.ts:105:5 › camera service offline: the health row says so and a test shows the reason
[3/5] [works-admin] › qa\tests\works\admin\pages-lockers.works.spec.ts:113:5 › emergency unlock waits for the confirm, then the locker is EMPTY with an ADMIN opening; out of service and back
[4/5] [works-admin] › qa\tests\works\admin\pages-lockers.works.spec.ts:158:5 › keyboard: the cards, then the panel controls in reading order
[5/5] [works-admin] › qa\tests\works\admin\pages-lockers.works.spec.ts:164:5 › without an admin session the page is not reachable
  5 passed (45.8s)
```

## PASS: 6 stable (3 runs)

```
baselines: 54 files in design/baselines/redesign/admin/pages-lockers.visual.spec.ts
run 1: PASS in 81 s (27 passed (1.3m))
run 2: PASS in 69 s (27 passed (1.1m))
run 3: PASS in 76 s (27 passed (1.2m))
```

## PASS: 7 suite

```
shared batch run at fa806c84 (suite-admin-fa806c84.json):
npx playwright test --project=visual-admin --update-snapshots=none --reporter=line --workers=3 --retries=1 (602 s)
Running 245 tests using 3 workers
  245 passed (10.0m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (15 s)

npx tsc --noEmit -p . (5 s)
```

## PASS: 9 build

```
npx next build (75 s)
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
(node:20620) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/admin/hero.ts?id=1794252161037 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\admin\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
