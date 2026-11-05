# Gate: pages/shop-auth-login

2026-11-05T14:53:14.641Z, at 450f362 + uncommitted changes. Verdict: **FAIL**

## PASS: 1 references

```
2 refs: ref-01-poshmark-login.png, ref-02-depop-login.png
```

## PASS: 2 cited

```
client/shop/app/auth/login/page.tsx
client/shop/app/auth/register/page.tsx
client/shop/components/auth-login/auth-login.tsx
client/shop/components/auth-register/auth-register.tsx
client/shop/components/auth-shell/auth-shell.css
client/shop/components/auth-shell/auth-shell.tsx
client/shop/harness/pages/shop-auth-login.tsx
client/shop/harness/pages/shop-auth-register.tsx
client/shop/harness/registry.ts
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
npx playwright test qa/tests/works/shop/pages-auth-login.works.spec.ts --project=works-shop --reporter=line (17 s)
Running 5 tests using 1 worker
[1/5] [works-shop] › qa\tests\works\shop\pages-auth-login.works.spec.ts:24:7 › login › the shelf shows the real numbers
[2/5] [works-shop] › qa\tests\works\shop\pages-auth-login.works.spec.ts:36:7 › login › empty and malformed fields are refused before anything is sent
[3/5] [works-shop] › qa\tests\works\shop\pages-auth-login.works.spec.ts:53:7 › login › a wrong password is refused with one message
[4/5] [works-shop] › qa\tests\works\shop\pages-auth-login.works.spec.ts:64:7 › login › a real account signs in; ?next= is honoured for same-origin paths only
[5/5] [works-shop] › qa\tests\works\shop\pages-auth-login.works.spec.ts:83:7 › login › Show / Hide, Forgot and Create an account
  5 passed (14.2s)
```

## FAIL: 6 stable (3 runs)

```
baselines: 36 files in design/baselines/redesign/shop/pages-auth-login.visual.spec.ts
run 1: PASS in 63 s (18 passed (1.0m))
run 2: FAIL in 141 s (16 failed;   2 passed (2.1m))
[4/18] [rd-shop-390] › qa\tests\visual\redesign\shop\pages-auth-login.visual.spec.ts:13:7 › login shelf error @pages/shop-auth-login
[6/18] [rd-shop-390] › qa\tests\visual\redesign\shop\pages-auth-login.visual.spec.ts:22:5 › login field errors @pages/shop-auth-login
    Error: page.goto: net::ERR_ABORTED; maybe frame was detached?
    Error Context: design\screenshots\test-runs\pages-auth-login.visual-login-refused-rd-shop-390\error-context.md
    Error: page.goto: net::ERR_ABORTED; maybe frame was detached?
      17 |     if (state !== 'loading') await page.locator(`[data-auth-shelf="${state === 'error' ? 'failed' : 'ready'}"]`).waitFor({ timeout: 30_000 });
    Error Context: design\screenshots\test-runs\pages-auth-login.visual-login-shelf-empty-rd-shop-768\error-context.md
    Error: page.goto: net::ERR_ABORTED; maybe frame was detached?
      17 |     if (state !== 'loading') await page.locator(`[data-auth-shelf="${state === 'error' ? 'failed' : 'ready'}"]`).waitFor({ timeout: 30_000 });
    Error Context: design\screenshots\test-runs\pages-auth-login.visual-login-shelf-empty-rd-shop-390\error-context.md
    Error: page.goto: Test timeout of 30000ms exceeded.
      17 |     if (state !== 'loading') await page.locator(`[data-auth-shelf="${state === 'error' ? 'failed' : 'ready'}"]`).waitFor({ timeout: 30_000 });
    design\screenshots\test-runs\pages-auth-login.visual-login-shelf-populated-rd-shop-390\test-failed-1.png
    Error Context: design\screenshots\test-runs\pages-auth-login.visual-login-shelf-populated-rd-shop-390\error-context.md
    Error: page.goto: net::ERR_ABORTED; maybe frame was detached?
      17 |     if (state !== 'loading') await page.locator(`[data-auth-shelf="${state === 'error' ? 'failed' : 'ready'}"]`).waitFor({ timeout: 30_000 });
    Error Context: design\screenshots\test-runs\pages-auth-login.visual-login-shelf-loading-rd-shop-390\error-context.md
  6) [rd-shop-390] › qa\tests\visual\redesign\shop\pages-auth-login.visual.spec.ts:22:5 › login field errors @pages/shop-auth-login 
    Error: page.goto: net::ERR_ABORTED; maybe frame was detached?
      22 | test('login field errors', { tag: '@pages/shop-auth-login' }, async ({ page }) => {
      27 |   await page.locator('[data-error-summary]').waitFor();
    Error Context: design\screenshots\test-runs\pages-auth-login.visual-login-field-errors-rd-shop-390\error-context.md
  7) [rd-shop-390] › qa\tests\visual\redesign\shop\pages-auth-login.visual.spec.ts:13:7 › login shelf error @pages/shop-auth-login 
    Error: page.goto: net::ERR_ABORTED; maybe frame was detached?
      17 |     if (state !== 'loading') await page.locator(`[data-auth-shelf="${state === 'error' ? 'failed' : 'ready'}"]`).waitFor({ timeout: 30_000 });
    Error Context: design\screenshots\test-runs\pages-auth-login.visual-login-shelf-error-rd-shop-390\error-context.md
[9/18] [rd-shop-768] › qa\tests\visual\redesign\shop\pages-auth-login.visual.spec.ts:13:7 › login shelf error @pages/shop-auth-login
[10/18] [rd-shop-768] › qa\tests\visual\redesign\shop\pages-auth-login.visual.spec.ts:22:5 › login field errors @pages/shop-auth-login
    Error: page.goto: Test timeout of 30000ms exceeded.
      17 |     if (state !== 'loading') await page.locator(`[data-auth-shelf="${state === 'error' ? 'failed' : 'ready'}"]`).waitFor({ timeout: 30_000 });
```

## FAIL: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (1481 s)
    [rd-shop-768] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:33:5 › text-input password toggle states and shown @elements/text-input 
    [rd-shop-768] › qa\tests\visual\redesign\shop\motion-modal-motion.visual.spec.ts:9:5 › modal motion harness @motion/modal-motion 
    [rd-shop-768] › qa\tests\visual\redesign\shop\motion-number-change.visual.spec.ts:9:5 › number change harness @motion/number-change 
  9 flaky
    [rd-shop-768] › qa\tests\visual\redesign\shop\loading-boot-loader.visual.spec.ts:15:5 › boot loader try again states @loading/boot-loader 
    [rd-shop-768] › qa\tests\visual\redesign\shop\motion-page-transitions.visual.spec.ts:9:5 › page transitions harness @motion/page-transitions 
    [rd-shop-768] › qa\tests\visual\redesign\shop\motion-press-feedback.visual.spec.ts:14:5 › press feedback board @motion/press-feedback 
    [rd-shop-768] › qa\tests\visual\redesign\shop\motion-press-feedback.visual.spec.ts:20:7 › press feedback chip states @motion/press-feedback 
    [rd-shop-768] › qa\tests\visual\redesign\shop\motion-press-feedback.visual.spec.ts:20:7 › press feedback icon-button states @motion/press-feedback 
    [rd-shop-768] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow 
    [rd-shop-1440] › qa\tests\visual\redesign\shop\components-receipt-summary.visual.spec.ts:19:5 › receipt summary harness @components/receipt-summary 
    [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:25:5 › tooltip harness @elements/tooltip 
    [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:70:5 › tooltip icon button states @elements/tooltip 
  4 skipped
  421 passed (24.6m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (11 s)

npx tsc --noEmit -p . (5 s)
```

## PASS: 9 build

```
npx next build (92 s)
├ ○ /listings                            3.42 kB         453 kB
├ ○ /profile                              8.3 kB         420 kB
├ ○ /refunds/new                         7.08 kB         405 kB
├ ○ /sell                                8.64 kB         449 kB
└ ○ /wallet                              8.47 kB         492 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.33 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:29024) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793890364616 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
