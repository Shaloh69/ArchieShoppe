# Gate: pages/admin-lockers

2026-11-11T16:36:06.172Z, at 8c41a01. Verdict: **PASS**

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
npx playwright test qa/tests/works/admin/pages-lockers.works.spec.ts --project=works-admin --reporter=line (39 s)
Running 6 tests using 1 worker
[1/6] [works-admin] › qa\tests\works\admin\pages-lockers.works.spec.ts:53:5 › pick a locker, test its camera (frame + last test), assign a camera and set it back to Auto
[2/6] [works-admin] › qa\tests\works\admin\pages-lockers.works.spec.ts:106:5 › camera service offline: the health row says so and a test shows the reason
[3/6] [works-admin] › qa\tests\works\admin\pages-lockers.works.spec.ts:114:5 › emergency unlock waits for the confirm, then the locker is EMPTY with an ADMIN opening; out of service and back
[4/6] [works-admin] › qa\tests\works\admin\pages-lockers.works.spec.ts:159:5 › keyboard: the cards, then the panel controls in reading order
[5/6] [works-admin] › qa\tests\works\admin\pages-lockers.works.spec.ts:165:5 › without an admin session the page is not reachable
[6/6] [works-admin] › qa\tests\works\admin\pages-lockers.works.spec.ts:171:5 › E11.22: a locker waiting to be collected: Clear is disabled while the seller has days, then clears to the counter with a reason
  6 passed (36.2s)
```

## PASS: 6 stable (3 runs)

```
baselines: 84 files in design/baselines/redesign/admin/pages-lockers.visual.spec.ts
run 1: PASS in 194 s (42 passed (3.2m))
run 2: PASS in 221 s (42 passed (3.6m))
run 3: PASS in 222 s (42 passed (3.7m))
```

## PASS: 7 suite

```
npx playwright test --project=visual-admin --project=rd-admin-390 --project=rd-admin-768 --project=rd-admin-1440 --update-snapshots=none --reporter=line --workers=1 --retries=1 (2419 s)
[331/341] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:84:7 › users: error @pages/admin-users
[332/341] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:90:5 › users: deactivate dialog, reason missing @pages/admin-users
[333/341] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:99:5 › users: delete dialog @pages/admin-users
[334/341] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: to-check @pages/admin-verification
[335/341] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: approved @pages/admin-verification
[336/341] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: refused @pages/admin-verification
[337/341] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: empty @pages/admin-verification
[338/341] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: loading @pages/admin-verification
[339/341] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: error @pages/admin-verification
[340/341] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:65:5 › verification: photo no longer stored @pages/admin-verification
[341/341] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:71:5 › verification: approve dialog @pages/admin-verification
[342/341] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:78:5 › verification: refuse dialog error @pages/admin-verification
  1 flaky
    [rd-admin-390] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:84:7 › users: loading @pages/admin-users 
  340 passed (40.3m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (31 s)

npx tsc --noEmit -p . (7 s)
```

## PASS: 9 build

```
npx next build (72 s)
├ ƒ /refunds/[id]                          336 B         171 kB
├ ○ /reports                             5.53 kB         531 kB
├ ○ /settings                            4.66 kB         402 kB
├ ○ /stock                                5.9 kB         169 kB
├ ○ /subscriptions                       2.83 kB         166 kB
├ ○ /top-ups                             4.73 kB         462 kB
├ ○ /transactions                        8.78 kB         465 kB
├ ○ /users                               10.6 kB         416 kB
└ ○ /verification                        5.11 kB         164 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.35 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
