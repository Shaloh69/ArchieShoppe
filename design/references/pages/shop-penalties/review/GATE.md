# Gate: pages/shop-penalties

2026-11-09T22:45:09.509Z, at e414767 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/shop/app/(rebuilt)/penalties/page.tsx
client/shop/components/hold-banner/hold-banner.css
client/shop/components/hold-banner/hold-banner.tsx
client/shop/components/shop-penalties/shop-penalties.css
client/shop/components/shop-penalties/shop-penalties.tsx
client/shop/harness/pages/shop-penalties.tsx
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
npx playwright test qa/tests/works/shop/pages-penalties.works.spec.ts --project=works-shop --reporter=line (24 s)
Running 4 tests using 1 worker
[1/4] [works-shop] › qa\tests\works\shop\pages-penalties.works.spec.ts:16:5 › signed out shows the log-in block
[2/4] [works-shop] › qa\tests\works\shop\pages-penalties.works.spec.ts:21:5 › an owed penalty is listed, the banner shows, Pay takes it from the wallet once; a short wallet is refused
[3/4] [works-shop] › qa\tests\works\shop\pages-penalties.works.spec.ts:51:5 › E6.2: Pay by GCash: the QR and amount, the proof sent, the row says it is being checked and the wallet button is gone; accepted, it is paid by GCash
[4/4] [works-shop] › qa\tests\works\shop\pages-penalties.works.spec.ts:77:5 › a held account: the hold block, asking for a review is recorded, buying is refused with the hold message
  4 passed (22.5s)
```

## PASS: 6 stable (3 runs)

```
baselines: 48 files in design/baselines/redesign/shop/pages-penalties.visual.spec.ts
run 1: PASS in 39 s (24 passed (37.2s))
run 2: PASS in 42 s (24 passed (40.3s))
run 3: PASS in 45 s (24 passed (43.3s))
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
npx tsc --noEmit -p . (8 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (39 s)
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
