# Gate: pages/shop-auth-login

2026-11-09T19:33:47.539Z, at fa806c8 + uncommitted changes. Verdict: **PASS**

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
npx playwright test qa/tests/works/shop/pages-auth-login.works.spec.ts --project=works-shop --reporter=line (19 s)
Running 6 tests using 1 worker
[1/6] [works-shop] › qa\tests\works\shop\pages-auth-login.works.spec.ts:24:7 › login › the shelf shows the real numbers
[2/6] [works-shop] › qa\tests\works\shop\pages-auth-login.works.spec.ts:36:7 › login › empty and malformed fields are refused before anything is sent
[3/6] [works-shop] › qa\tests\works\shop\pages-auth-login.works.spec.ts:53:7 › login › a wrong password is refused with one message
[4/6] [works-shop] › qa\tests\works\shop\pages-auth-login.works.spec.ts:64:7 › login › a real account signs in; ?next= is honoured for same-origin paths only
[5/6] [works-shop] › qa\tests\works\shop\pages-auth-login.works.spec.ts:83:7 › login › Show / Hide, Forgot and Create an account
[6/6] [works-shop] › qa\tests\works\shop\pages-auth-login.works.spec.ts:94:7 › login › a deactivated account is told so at sign-in, and ?deactivated=1 shows the same notice
  6 passed (17.3s)
```

## PASS: 6 stable (3 runs)

```
baselines: 42 files in design/baselines/redesign/shop/pages-auth-login.visual.spec.ts
run 1: PASS in 45 s (21 passed (43.0s))
run 2: PASS in 29 s (21 passed (27.4s))
run 3: PASS in 29 s (21 passed (27.0s))
```

## PASS: 7 suite

```
shared batch run at fa806c84 (suite-shop-fa806c84.json):
npx playwright test --project=visual-shop --update-snapshots=none --reporter=line --workers=3 --retries=1 (788 s)
Running 684 tests using 3 workers
  4 skipped
  680 passed (13.1m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (18 s)

npx tsc --noEmit -p . (5 s)
```

## PASS: 9 build

```
npx next build (65 s)
├ ○ /refunds/new                         4.95 kB         179 kB
├ ○ /sell                                5.19 kB         185 kB
├ ○ /wallet                              1.81 kB         192 kB
├ ○ /wallet/cashout                        139 B         103 kB
└ ○ /wallet/top-up                         139 B         103 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.38 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:29100) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1794252787386 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
