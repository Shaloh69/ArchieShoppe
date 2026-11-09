# Gate: pages/admin-users

2026-11-09T19:29:23.123Z, at fa806c8 + uncommitted changes. Verdict: **FAIL**

## FAIL: 1 references

```
"What we take" does not name the reused item components/tabs-segmented
"What we take" does not name the reused item theming/palette
"What we take" does not name the reused item theming/typography
"What we take" does not name the reused item theming/spacing-radius-shadow
"What we take" does not name the reused item theming/iconography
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
npx playwright test qa/tests/works/admin/pages-users.works.spec.ts --project=works-admin --reporter=line (32 s)
Running 5 tests using 1 worker
[1/5] [works-admin] › qa\tests\works\admin\pages-users.works.spec.ts:23:5 › pick from the list, verify, make seller and back to buyer
[2/5] [works-admin] › qa\tests\works\admin\pages-users.works.spec.ts:45:5 › deactivate with a reason (required), sign-in refused; reactivate with a reason, sign-in back; history lists both
[3/5] [works-admin] › qa\tests\works\admin\pages-users.works.spec.ts:77:5 › delete: only on a deactivated account, the email typed; an account with no history is removed
[4/5] [works-admin] › qa\tests\works\admin\pages-users.works.spec.ts:98:5 › keyboard: the panel controls in reading order
[5/5] [works-admin] › qa\tests\works\admin\pages-users.works.spec.ts:104:5 › without an admin session the page is not reachable
  5 passed (29.0s)
```

## PASS: 6 stable (3 runs)

```
baselines: 54 files in design/baselines/redesign/admin/pages-users.visual.spec.ts
run 1: PASS in 75 s (27 passed (1.2m))
run 2: PASS in 69 s (27 passed (1.1m))
run 3: PASS in 74 s (27 passed (1.2m))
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
npx tsc --noEmit -p . (13 s)

npx tsc --noEmit -p . (5 s)
```

## PASS: 9 build

```
npx next build (68 s)
├ ○ /refunds                             4.09 kB         439 kB
├ ƒ /refunds/[id]                          322 B         169 kB
├ ○ /reports                             5.53 kB         530 kB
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
