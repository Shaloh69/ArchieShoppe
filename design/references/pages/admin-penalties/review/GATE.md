# Gate: pages/admin-penalties

2026-11-18T06:07:50.057Z, at 59082d8c + uncommitted changes. Verdict: **FAIL**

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
npx playwright test qa/tests/works/admin/pages-penalties.works.spec.ts --project=works-admin --reporter=line (75 s)
      211 | /** Logs a throwaway account into an app through its real login form. */
      212 | export async function loginUI(page: Page, who: { email: string; password: string }) {
    > 213 |   await page.goto('/auth/login', { waitUntil: 'load', timeout: 60_000 });
          |              ^
      214 |   await page.locator('input[type="email"], input[name="email"]').first().fill(who.email);
      215 |   await page.locator('input[type="password"]').first().fill(who.password);
      216 |   await page.locator('button[type="submit"]').first().click();
        at loginUI (E:\UniThrift\dev\qa\tests\works\_works.ts:213:14)
        at E:\UniThrift\dev\qa\tests\works\admin\pages-penalties.works.spec.ts:15:16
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
run 1: FAIL in 360 s (12 failed;   9 passed (6.0m))
    TimeoutError: page.goto: Timeout 60000ms exceeded.
    Error Context: design\screenshots\test-runs\pages-penalties.visual-penalties-owed-rd-admin-390\error-context.md
    TimeoutError: page.goto: Timeout 60000ms exceeded.
    Error Context: design\screenshots\test-runs\pages-penalties.visual-penalties-user-rd-admin-390\error-context.md
    TimeoutError: page.goto: Timeout 60000ms exceeded.
    Error Context: design\screenshots\test-runs\pages-penalties.visual-penalties-all-rd-admin-390\error-context.md
[6/21] [rd-admin-390] › qa\tests\visual\redesign\admin\pages-penalties.visual.spec.ts:69:7 › penalties: error @pages/admin-penalties
  4) [rd-admin-390] › qa\tests\visual\redesign\admin\pages-penalties.visual.spec.ts:69:7 › penalties: error @pages/admin-penalties 
    TimeoutError: page.goto: Timeout 60000ms exceeded.
    design\screenshots\test-runs\pages-penalties.visual-penalties-error-rd-admin-390\test-failed-1.png
    Error Context: design\screenshots\test-runs\pages-penalties.visual-penalties-error-rd-admin-390\error-context.md
    TimeoutError: page.goto: Timeout 60000ms exceeded.
    design\screenshots\test-runs\pages-penalties.visual-penalties-loading-rd-admin-390\test-failed-1.png
    Error Context: design\screenshots\test-runs\pages-penalties.visual-penalties-loading-rd-admin-390\error-context.md
    TimeoutError: page.goto: Timeout 60000ms exceeded.
    design\screenshots\test-runs\pages-penalties.visual-penalties-empty-rd-admin-390\test-failed-1.png
    Error Context: design\screenshots\test-runs\pages-penalties.visual-penalties-empty-rd-admin-390\error-context.md
    Error: loginAs(admin) did not navigate away from /auth/login — is the local dev DB seeded?
    > 41 |       throw new Error(`loginAs(${role}) did not navigate away from ${loginPath} — is the local dev DB seeded?`);
    design\screenshots\test-runs\pages-penalties.visual-penalties-waive-dialog-rd-admin-390\test-failed-1.png
    Error Context: design\screenshots\test-runs\pages-penalties.visual-penalties-waive-dialog-rd-admin-390\error-context.md
    Error: loginAs(admin) did not navigate away from /auth/login — is the local dev DB seeded?
    > 41 |       throw new Error(`loginAs(${role}) did not navigate away from ${loginPath} — is the local dev DB seeded?`);
    design\screenshots\test-runs\pages-penalties.visual-penalties-owed-rd-admin-768\test-failed-1.png
    Error Context: design\screenshots\test-runs\pages-penalties.visual-penalties-owed-rd-admin-768\error-context.md
    Error: loginAs(admin) did not navigate away from /auth/login — is the local dev DB seeded?
    > 41 |       throw new Error(`loginAs(${role}) did not navigate away from ${loginPath} — is the local dev DB seeded?`);
    design\screenshots\test-runs\pages-penalties.visual-penalties-all-rd-admin-768\test-failed-1.png
    Error Context: design\screenshots\test-runs\pages-penalties.visual-penalties-all-rd-admin-768\error-context.md
    TimeoutError: page.goto: Timeout 60000ms exceeded.
```

## PASS: 7 suite

```
npx playwright test --project=visual-admin --project=rd-admin-390 --project=rd-admin-768 --project=rd-admin-1440 --update-snapshots=none --reporter=line --workers=3 --retries=1 (1046 s)
[380/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:60:7 › verification: approved @pages/admin-verification
[381/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:60:7 › verification: refused @pages/admin-verification
[382/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:60:7 › verification: empty @pages/admin-verification
[383/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:60:7 › verification: loading @pages/admin-verification
[384/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:60:7 › verification: error @pages/admin-verification
[385/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:66:5 › verification: zoomed in @pages/admin-verification
[386/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:73:5 › verification: turned a quarter @pages/admin-verification
[387/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:81:5 › verification: photo no longer stored @pages/admin-verification
[388/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:87:5 › verification: approve dialog @pages/admin-verification
[389/386] [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:94:5 › verification: refuse dialog error @pages/admin-verification
  3 flaky
    [rd-admin-390] › qa\tests\visual\redesign\admin\pages-payment-proofs.visual.spec.ts:59:7 › payment proofs: to-check @pages/admin-payment-proofs 
    [rd-admin-390] › qa\tests\visual\redesign\admin\pages-payment-proofs.visual.spec.ts:59:7 › payment proofs: accepted @pages/admin-payment-proofs 
    [rd-admin-390] › qa\tests\visual\redesign\admin\pages-payment-proofs.visual.spec.ts:59:7 › payment proofs: rejected @pages/admin-payment-proofs 
  383 passed (17.4m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (12 s)

npx tsc --noEmit -p . (6 s)
```

## PASS: 9 build

```
npx next build (51 s)
├ ○ /subscriptions                       6.23 kB         166 kB
├ ○ /top-ups                             4.73 kB         462 kB
├ ○ /transactions                        8.78 kB         466 kB
├ ○ /users                               10.6 kB         416 kB
└ ○ /verification                        6.54 kB         166 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.37 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:17624) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///E:/UniThrift/dev/client/admin/hero.ts?id=1794982036730 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to E:\UniThrift\dev\client\admin\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
