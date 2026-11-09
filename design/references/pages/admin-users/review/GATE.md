# Gate: pages/admin-users

2026-11-09T21:23:17.427Z, at 7e83826 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/admin/app/(workspace)/users/loading.tsx
client/admin/app/(workspace)/users/page.tsx
client/admin/components/users-admin/users-admin.css
client/admin/components/users-admin/users-admin.tsx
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
npx playwright test qa/tests/works/admin/pages-users.works.spec.ts --project=works-admin --reporter=line (51 s)
Running 5 tests using 1 worker
[1/5] [works-admin] › qa\tests\works\admin\pages-users.works.spec.ts:23:5 › pick from the list, verify, make seller and back to buyer
[2/5] [works-admin] › qa\tests\works\admin\pages-users.works.spec.ts:45:5 › deactivate with a reason (required), sign-in refused; reactivate with a reason, sign-in back; history lists both
[3/5] [works-admin] › qa\tests\works\admin\pages-users.works.spec.ts:77:5 › delete: only on a deactivated account, the email typed; an account with no history is removed
[4/5] [works-admin] › qa\tests\works\admin\pages-users.works.spec.ts:98:5 › keyboard: the panel controls in reading order
[5/5] [works-admin] › qa\tests\works\admin\pages-users.works.spec.ts:104:5 › without an admin session the page is not reachable
  5 passed (49.2s)
```

## PASS: 6 stable (3 runs)

```
baselines: 54 files in design/baselines/redesign/admin/pages-users.visual.spec.ts
run 1: PASS in 55 s (27 passed (53.8s))
run 2: PASS in 57 s (27 passed (55.2s))
run 3: PASS in 69 s (27 passed (1.1m))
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
npx tsc --noEmit -p . (12 s)

npx tsc --noEmit -p . (5 s)
```

## PASS: 9 build

```
npx next build (63 s)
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
(node:25224) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/admin/hero.ts?id=1794259355933 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\admin\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
