# Gate: pages/shop-sell

2026-11-08T08:38:17.411Z, at 2f5c3f8 + uncommitted changes. Verdict: **FAIL**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/shop/app/(rebuilt)/sell/page.tsx
client/shop/components/shop-sell/shop-sell.css
client/shop/components/shop-sell/shop-sell.tsx
client/shop/harness/pages/shop-sell.tsx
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
npx playwright test qa/tests/works/shop/pages-sell.works.spec.ts --project=works-shop --reporter=line (29 s)
Running 11 tests using 1 worker
[1/11] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:25:7 › sell › signed out shows the log-in gate
[2/11] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:31:7 › sell › a buyer account can become a seller
[3/11] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:40:7 › sell › empty details are refused with nothing sent; the plan step wants a plan
[4/11] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:56:7 › sell › the whole flow creates a DRAFT with a slot and the code shown, and charges the plan price
[5/11] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:81:7 › sell › a description under 10 characters is refused on the form with nothing sent (it used to reach the API as "Validation error")
[6/11] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:96:7 › sell › a field the API refuses is named on the form, not a bare "Validation error", and nothing is charged
[7/11] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:117:7 › sell › the Others category is offered and is what the created item is saved with
[8/11] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:137:7 › sell › a short wallet cannot pay and nothing is created
[9/11] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:149:7 › sell › an API refusal is said in the form and the step stays
[10/11] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:164:7 › sell › E2.3: list into a locker I already rent: nothing charged, then replace a sold listing in it (?locker= preselects)
[11/11] [works-shop] › qa\tests\works\shop\pages-sell.works.spec.ts:206:7 › sell › E5.3: listing several identical units
  11 passed (27.8s)
```

## FAIL: 6 stable (3 runs)

```
baselines: 66 files in design/baselines/redesign/shop/pages-sell.visual.spec.ts
run 1: FAIL in 49 s (8 failed;   25 passed (47.2s))
[6/33] [rd-shop-390] › qa\tests\visual\redesign\shop\pages-sell.visual.spec.ts:76:5 › sell field errors @pages/shop-sell
[7/33] [rd-shop-390] › qa\tests\visual\redesign\shop\pages-sell.visual.spec.ts:123:7 › sell plans error @pages/shop-sell
[15/33] [rd-shop-768] › qa\tests\visual\redesign\shop\pages-sell.visual.spec.ts:76:5 › sell field errors @pages/shop-sell
[20/33] [rd-shop-768] › qa\tests\visual\redesign\shop\pages-sell.visual.spec.ts:123:7 › sell plans error @pages/shop-sell
[26/33] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-sell.visual.spec.ts:76:5 › sell field errors @pages/shop-sell
[30/33] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-sell.visual.spec.ts:123:7 › sell plans error @pages/shop-sell
    Error: loginAs(buyer) did not navigate away from /auth/login — is the local dev DB seeded?
    > 41 |       throw new Error(`loginAs(${role}) did not navigate away from ${loginPath} — is the local dev DB seeded?`);
    design\screenshots\test-runs\pages-sell.visual-sell-buyer-gate-rd-shop-1440\test-failed-1.png
    Error Context: design\screenshots\test-runs\pages-sell.visual-sell-buyer-gate-rd-shop-1440\error-context.md
    Error: loginAs(seller) did not navigate away from /auth/login — is the local dev DB seeded?
    > 41 |       throw new Error(`loginAs(${role}) did not navigate away from ${loginPath} — is the local dev DB seeded?`);
    design\screenshots\test-runs\pages-sell.visual-sell-details-rd-shop-1440\test-failed-1.png
    Error Context: design\screenshots\test-runs\pages-sell.visual-sell-details-rd-shop-1440\error-context.md
  3) [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-sell.visual.spec.ts:76:5 › sell field errors @pages/shop-sell 
    Error: loginAs(seller) did not navigate away from /auth/login — is the local dev DB seeded?
    > 41 |       throw new Error(`loginAs(${role}) did not navigate away from ${loginPath} — is the local dev DB seeded?`);
    design\screenshots\test-runs\pages-sell.visual-sell-field-errors-rd-shop-1440\test-failed-1.png
    Error Context: design\screenshots\test-runs\pages-sell.visual-sell-field-errors-rd-shop-1440\error-context.md
    Error: loginAs(seller) did not navigate away from /auth/login — is the local dev DB seeded?
    > 41 |       throw new Error(`loginAs(${role}) did not navigate away from ${loginPath} — is the local dev DB seeded?`);
    design\screenshots\test-runs\pages-sell.visual-sell-plan-rd-shop-1440\test-failed-1.png
    Error Context: design\screenshots\test-runs\pages-sell.visual-sell-plan-rd-shop-1440\error-context.md
    Error: loginAs(seller) did not navigate away from /auth/login — is the local dev DB seeded?
    > 41 |       throw new Error(`loginAs(${role}) did not navigate away from ${loginPath} — is the local dev DB seeded?`);
    design\screenshots\test-runs\pages-sell.visual-sell-review-rd-shop-1440\test-failed-1.png
    Error Context: design\screenshots\test-runs\pages-sell.visual-sell-review-rd-shop-1440\error-context.md
    Error: loginAs(seller) did not navigate away from /auth/login — is the local dev DB seeded?
    > 41 |       throw new Error(`loginAs(${role}) did not navigate away from ${loginPath} — is the local dev DB seeded?`);
    design\screenshots\test-runs\pages-sell.visual-sell-created-rd-shop-1440\test-failed-1.png
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (935 s)
[669/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:43:7 › wallet activity loading @pages/shop-wallet
[670/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:52:7 › wallet topup tab @pages/shop-wallet
[671/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:52:7 › wallet cashout tab @pages/shop-wallet
[672/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-empty-state-art.visual.spec.ts:9:5 › empty-state art harness @sprites/empty-state-art
[673/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:10:5 › icon set harness @sprites/icon-set
[674/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:17:5 › icon set copy cell states @sprites/icon-set
[675/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-mascot.visual.spec.ts:9:5 › mascot harness @sprites/mascot
[676/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-onboarding-art.visual.spec.ts:9:5 › onboarding art harness @sprites/onboarding-art
[677/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[678/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[679/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[680/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[681/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  4 skipped
  677 passed (15.6m)
```

## FAIL: 8 typecheck

```
npx tsc --noEmit -p . (17 s)

npx tsc --noEmit -p . (4 s)
qa/tests/visual/redesign/admin/pages-chat-moderation.visual.spec.ts(33,17): error TS2345: Argument of type '{ id: string; fullName: string; email: string; chatMutedUntil: string; }' is not assignable to parameter of type '{ id: string; fullName: string; email: string; chatMutedUntil: null; }'.
  Types of property 'chatMutedUntil' are incompatible.
    Type 'string' is not assignable to type 'null'.
qa/tests/visual/redesign/admin/pages-chat-moderation.visual.spec.ts(37,17): error TS2345: Argument of type '{ id: string; fullName: string; email: string; chatMutedUntil: string; }' is not assignable to parameter of type '{ id: string; fullName: string; email: string; chatMutedUntil: null; }'.
  Types of property 'chatMutedUntil' are incompatible.
    Type 'string' is not assignable to type 'null'.
```

## PASS: 9 build

```
npx next build (53 s)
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
(node:29260) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1794127067262 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
