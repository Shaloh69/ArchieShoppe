# Gate: pages/shop-profile

2026-11-10T13:05:39.158Z, at d10314d2 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/shop/app/(rebuilt)/profile/page.tsx
client/shop/components/shop-profile/shop-profile.css
client/shop/components/shop-profile/shop-profile.tsx
client/shop/components/shop-profile/verify-section.tsx
client/shop/harness/pages/shop-profile.tsx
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
npx playwright test qa/tests/works/shop/pages-profile.works.spec.ts --project=works-shop --reporter=line (24 s)
Running 8 tests using 1 worker
[1/8] [works-shop] › qa\tests\works\shop\pages-profile.works.spec.ts:19:7 › profile › signed out shows the log-in gate
[2/8] [works-shop] › qa\tests\works\shop\pages-profile.works.spec.ts:24:7 › profile › shows the account the API returns
[3/8] [works-shop] › qa\tests\works\shop\pages-profile.works.spec.ts:34:7 › profile › a new name is saved and shown
[4/8] [works-shop] › qa\tests\works\shop\pages-profile.works.spec.ts:44:7 › profile › a short password is refused with nothing sent; a valid one changes the login
[5/8] [works-shop] › qa\tests\works\shop\pages-profile.works.spec.ts:60:7 › profile › a photo upload sets the avatar
[6/8] [works-shop] › qa\tests\works\shop\pages-profile.works.spec.ts:68:7 › profile › a buyer becomes a seller and the offer goes away
[7/8] [works-shop] › qa\tests\works\shop\pages-profile.works.spec.ts:78:7 › profile › Log out ends the session and lands on log in
[8/8] [works-shop] › qa\tests\works\shop\pages-profile.works.spec.ts:89:7 › profile › verification: send a photo, read the refusal, send again, then verified
  8 passed (22.7s)
```

## PASS: 6 stable (3 runs)

```
baselines: 42 files in design/baselines/redesign/shop/pages-profile.visual.spec.ts
run 1: PASS in 44 s (21 passed (42.0s))
run 2: PASS in 33 s (21 passed (31.6s))
run 3: PASS in 44 s (21 passed (42.4s))
```

## PASS: 7 suite

```
shared batch run at d10314d2 (suite-shop-d10314d2.json):
npx playwright test --project=visual-shop --update-snapshots=none --reporter=line --workers=3 --retries=1 (702 s)
Running 717 tests using 3 workers
  4 skipped
  713 passed (11.7m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (13 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (38 s)
├ ○ /refunds/new                         6.31 kB         180 kB
├ ○ /sell                                5.19 kB         186 kB
├ ○ /wallet                              1.81 kB         193 kB
├ ○ /wallet/cashout                        139 B         103 kB
└ ○ /wallet/top-up                         139 B         103 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.39 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:127784) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///E:/UniThrift/dev/client/shop/hero.ts?id=1794315915036 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to E:\UniThrift\dev\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
