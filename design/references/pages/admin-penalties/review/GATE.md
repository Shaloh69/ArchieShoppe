# Gate: pages/admin-penalties

2026-11-12T18:44:25.350Z, at e96c5f65 + uncommitted changes. Verdict: **FAIL**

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

## FAIL: 5 works

```
npx playwright test qa/tests/works/admin/pages-penalties.works.spec.ts --project=works-admin --reporter=line (141 s)
      - navigating to "http://127.0.0.1:31012/penalties?userId=cmwdvj65303gkytdbbo4vx5kx&status=ALL", waiting until "load"
      14 |   const admin = await world.asAdmin();
      15 |   await loginUI(page, ADMIN);
    > 16 |   await page.goto(`/penalties?userId=${buyer.id}&status=ALL`, { waitUntil: 'load', timeout: 60_000 });
         |              ^
      17 |   await expect(page.locator('[data-penalties="ready"]')).toBeVisible({ timeout: 30_000 });
      18 |
      19 |   // Issue: both fields are checked before anything is sent.
        at E:\UniThrift\dev\qa\tests\works\admin\pages-penalties.works.spec.ts:16:14
    Error Context: design\screenshots\test-runs\pages-penalties.works-issu-21920-rom-the-page-the-DB-follows-works-admin\error-context.md
[2/3] [works-admin] › qa\tests\works\admin\pages-penalties.works.spec.ts:59:5 › without an admin session the page is not reachable
[3/3] [works-admin] › qa\tests\works\admin\pages-penalties.works.spec.ts:65:5 › a penalty shows what it is about: the item and the locker opening (admin and the user)
  1 failed
    [works-admin] › qa\tests\works\admin\pages-penalties.works.spec.ts:13:5 › issue, waive and lift a hold from the page; the DB follows 
  2 did not run
```

## FAIL: 6 stable (3 runs)

```
baselines: 42 files in design/baselines/redesign/admin/pages-penalties.visual.spec.ts
run 1: FAIL in 189 s (5 failed;   16 passed (3.1m))
    TimeoutError: page.goto: Timeout 60000ms exceeded.
    Error Context: design\screenshots\test-runs\pages-penalties.visual-penalties-user-rd-admin-390\error-context.md
    TimeoutError: page.goto: Timeout 60000ms exceeded.
    Error Context: design\screenshots\test-runs\pages-penalties.visual-penalties-all-rd-admin-390\error-context.md
    TimeoutError: page.goto: Timeout 60000ms exceeded.
    Error Context: design\screenshots\test-runs\pages-penalties.visual-penalties-owed-rd-admin-390\error-context.md
[6/21] [rd-admin-390] › qa\tests\visual\redesign\admin\pages-penalties.visual.spec.ts:69:7 › penalties: error @pages/admin-penalties
    TimeoutError: page.goto: Timeout 60000ms exceeded.
    design\screenshots\test-runs\pages-penalties.visual-penalties-loading-rd-admin-390\test-failed-1.png
    Error Context: design\screenshots\test-runs\pages-penalties.visual-penalties-loading-rd-admin-390\error-context.md
    TimeoutError: page.goto: Timeout 60000ms exceeded.
    Error Context: design\screenshots\test-runs\pages-penalties.visual-penalties-empty-rd-admin-390\error-context.md
[13/21] [rd-admin-768] › qa\tests\visual\redesign\admin\pages-penalties.visual.spec.ts:69:7 › penalties: error @pages/admin-penalties
[20/21] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-penalties.visual.spec.ts:69:7 › penalties: error @pages/admin-penalties
  5 failed
```

## FAIL: 7 suite

```
npx playwright test --project=visual-admin --project=rd-admin-390 --project=rd-admin-768 --project=rd-admin-1440 --update-snapshots=none --reporter=line --workers=3 --retries=1 (1015 s)
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: empty @pages/admin-verification 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: loading @pages/admin-verification 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: error @pages/admin-verification 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:65:5 › verification: photo no longer stored @pages/admin-verification 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:71:5 › verification: approve dialog @pages/admin-verification 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:78:5 › verification: refuse dialog error @pages/admin-verification 
  7 flaky
    [visual-admin] › qa\tests\visual\admin-visual.spec.ts:90:9 › admin — authenticated routes › /lockers 
    [visual-admin] › qa\tests\visual\admin-visual.spec.ts:90:9 › admin — authenticated routes › /listings 
    [visual-admin] › qa\tests\visual\admin-visual.spec.ts:90:9 › admin — authenticated routes › /analytics/verification 
    [visual-admin] › qa\tests\visual\admin-visual.spec.ts:90:9 › admin — authenticated routes › /analytics/inventory 
    [visual-admin] › qa\tests\visual\admin-visual.spec.ts:123:9 › admin — authenticated routes › /money 
    [visual-admin] › qa\tests\visual\admin-visual.spec.ts:123:9 › admin — authenticated routes › /money — books off 
    [visual-admin] › qa\tests\visual\admin-visual.spec.ts:133:7 › admin — authenticated routes › /reports 
  218 passed (16.9m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (12 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (36 s)
├ ○ /subscriptions                       6.23 kB         166 kB
├ ○ /top-ups                             4.73 kB         462 kB
├ ○ /transactions                        8.78 kB         466 kB
├ ○ /users                               10.6 kB         416 kB
└ ○ /verification                        5.11 kB         165 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.37 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:11956) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///E:/UniThrift/dev/client/admin/hero.ts?id=1794509043524 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to E:\UniThrift\dev\client\admin\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
