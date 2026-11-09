# Gate: pages/shop-wallet

2026-11-09T22:36:18.537Z, at e414767 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/shop/app/(rebuilt)/wallet/page.tsx
client/shop/components/shop-wallet/shop-wallet.css
client/shop/components/shop-wallet/shop-wallet.tsx
client/shop/harness/pages/shop-wallet.tsx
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
npx playwright test qa/tests/works/shop/pages-wallet.works.spec.ts --project=works-shop --reporter=line (40 s)
Running 7 tests using 1 worker
[1/7] [works-shop] › qa\tests\works\shop\pages-wallet.works.spec.ts:19:7 › wallet › signed out shows the log-in gate
[2/7] [works-shop] › qa\tests\works\shop\pages-wallet.works.spec.ts:25:7 › wallet › the balance and the activity are the API's
[3/7] [works-shop] › qa\tests\works\shop\pages-wallet.works.spec.ts:38:7 › wallet › a top-up request is a pending row and the balance rises only when an admin approves
[4/7] [works-shop] › qa\tests\works\shop\pages-wallet.works.spec.ts:56:7 › wallet › E6.2: the receipt shows the QR; a GCash proof is checked, sent, and shown on its request; a rejected one says why and goes again
[5/7] [works-shop] › qa\tests\works\shop\pages-wallet.works.spec.ts:102:7 › wallet › a cash-out request is a row and lowers the balance
[6/7] [works-shop] › qa\tests\works\shop\pages-wallet.works.spec.ts:120:7 › wallet › the tab is the URL
[7/7] [works-shop] › qa\tests\works\shop\pages-wallet.works.spec.ts:131:7 › wallet › a rejected top-up and a denied cash-out say why on their rows
  7 passed (38.6s)
```

## PASS: 6 stable (3 runs)

```
baselines: 42 files in design/baselines/redesign/shop/pages-wallet.visual.spec.ts
run 1: PASS in 30 s (21 passed (28.5s))
run 2: PASS in 36 s (21 passed (34.6s))
run 3: PASS in 40 s (21 passed (39.0s))
```

## PASS: 7 suite

```
shared batch run at e4147676 (suite-shop-e4147676.json):
npx playwright test --project=visual-shop --update-snapshots=none --reporter=line --workers=3 --retries=1 (816 s)
         |              ^
      55 |   await accountLoaded(page); // the marker reads "loading" before sign-in too (_redesign.ts)
      56 |   await page.locator(`[data-penalties-ready="${state}"]`).waitFor({ timeout: 30_000 });
      57 | }
        at open (D:\Projects-Shem\Thesis\2026\ArchieShoppe\qa\tests\visual\redesign\shop\pages-penalties.visual.spec.ts:54:14)
        at D:\Projects-Shem\Thesis\2026\ArchieShoppe\qa\tests\visual\redesign\shop\pages-penalties.visual.spec.ts:75:11
    attachment #1: screenshot (image/png) ──────────────────────────────────────────────────────────
    design\screenshots\test-runs\pages-penalties.visual-penalties-hold-asked-rd-shop-1440\test-failed-1.png
    ────────────────────────────────────────────────────────────────────────────────────────────────
    Error Context: design\screenshots\test-runs\pages-penalties.visual-penalties-hold-asked-rd-shop-1440\error-context.md
  2 flaky
    [rd-shop-390] › qa\tests\visual\redesign\shop\pages-profile.visual.spec.ts:28:7 › profile buyer @pages/shop-profile 
    [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-penalties.visual.spec.ts:72:7 › penalties hold-asked @pages/shop-penalties 
  4 skipped
  681 passed (13.6m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (9 s)

npx tsc --noEmit -p . (5 s)
```

## PASS: 9 build

```
npx next build (36 s)
├ ○ /lockers                              4.8 kB         180 kB
├ ○ /messages                            8.65 kB         184 kB
├ ○ /penalties                           4.58 kB         184 kB
├ ○ /profile                             4.57 kB         179 kB
├ ○ /refunds/new                         6.31 kB         180 kB
├ ○ /sell                                5.18 kB         185 kB
├ ○ /wallet                              1.81 kB         192 kB
├ ○ /wallet/cashout                        139 B         103 kB
└ ○ /wallet/top-up                         139 B         103 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.38 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
