# Gate: pages/admin-penalties

2026-11-13T17:09:37.230Z, at d5df58d4 + uncommitted changes. Verdict: **FAIL**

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
npx playwright test qa/tests/works/admin/pages-penalties.works.spec.ts --project=works-admin --reporter=line (48 s)
      79 |   await page.context().clearCookies();
      80 |   const shop = process.env.SHOP_URL ?? 'http://localhost:3000';
    > 81 |   await page.goto(`${shop}/auth/login`, { waitUntil: 'load', timeout: 60_000 });
         |              ^
      82 |   await page.locator('input[type="email"], input[name="email"]').first().fill(seller.email);
      83 |   await page.locator('input[type="password"]').first().fill(seller.password);
      84 |   await page.locator('button[type="submit"]').first().click();
        at C:\UniThrift\dev\qa\tests\works\admin\pages-penalties.works.spec.ts:81:14
    attachment #1: screenshot (image/png) ──────────────────────────────────────────────────────────
    design\screenshots\test-runs\pages-penalties.works-a-pe-47794-opening-admin-and-the-user--works-admin\test-failed-1.png
    ────────────────────────────────────────────────────────────────────────────────────────────────
    Error Context: design\screenshots\test-runs\pages-penalties.works-a-pe-47794-opening-admin-and-the-user--works-admin\error-context.md
  1 failed
    [works-admin] › qa\tests\works\admin\pages-penalties.works.spec.ts:65:5 › a penalty shows what it is about: the item and the locker opening (admin and the user) 
  2 passed (45.5s)
```

## PASS: 6 stable (3 runs)

```
baselines: 42 files in design/baselines/redesign/admin/pages-penalties.visual.spec.ts
run 1: PASS in 107 s (21 passed (1.7m))
run 2: PASS in 113 s (21 passed (1.8m))
run 3: PASS in 97 s (21 passed (1.6m))
```

## FAIL: 7 suite

```
npx playwright test --project=visual-admin --project=rd-admin-390 --project=rd-admin-768 --project=rd-admin-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (1835 s)
[369/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:90:5 › users: deactivate dialog, reason missing @pages/admin-users
[370/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:99:5 › users: delete dialog @pages/admin-users
[371/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: to-check @pages/admin-verification
[372/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: approved @pages/admin-verification
[373/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: refused @pages/admin-verification
[374/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: empty @pages/admin-verification
[375/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: loading @pages/admin-verification
[376/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: error @pages/admin-verification
[377/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:65:5 › verification: photo no longer stored @pages/admin-verification
[378/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:71:5 › verification: approve dialog @pages/admin-verification
[379/377] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:78:5 › verification: refuse dialog error @pages/admin-verification
  2 failed
    [rd-admin-768] › qa\tests\visual\redesign\admin\pages-chat-moderation.visual.spec.ts:73:7 › chat moderation: open @pages/admin-chat-moderation 
    [rd-admin-768] › qa\tests\visual\redesign\admin\pages-chat-moderation.visual.spec.ts:73:7 › chat moderation: done @pages/admin-chat-moderation 
  375 passed (30.5m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (28 s)

npx tsc --noEmit -p . (10 s)
```

## PASS: 9 build

```
npx next build (86 s)
├ ○ /subscriptions                       6.23 kB         166 kB
├ ○ /top-ups                             4.73 kB         462 kB
├ ○ /transactions                        8.78 kB         466 kB
├ ○ /users                               10.6 kB         416 kB
└ ○ /verification                        5.11 kB         165 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.36 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:2308) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///C:/UniThrift/dev/client/admin/hero.ts?id=1794589719744 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to C:\UniThrift\dev\client\admin\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
