# Gate: pages/shop-history

2026-11-09T22:32:04.541Z, at e414767 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/shop/app/(rebuilt)/history/page.tsx
client/shop/components/shop-history/shop-history.css
client/shop/components/shop-history/shop-history.tsx
client/shop/harness/pages/shop-history.tsx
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
npx playwright test qa/tests/works/shop/pages-history.works.spec.ts --project=works-shop --reporter=line (28 s)
Running 6 tests using 1 worker
[1/6] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:17:7 › orders › signed out shows the log-in gate
[2/6] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:22:7 › orders › a buyer with no orders sees the empty state
[3/6] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:29:7 › orders › a purchase shows its status and the API's pickup code; Request a refund goes to the form
[4/6] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:44:7 › orders › the seller sees it under Sales and never the buyer's code
[5/6] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:56:7 › orders › the tab is the URL
[6/6] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:66:7 › orders › E1.4: where a return stands, for the buyer and the seller, from the real API
  6 passed (26.2s)
```

## PASS: 6 stable (3 runs)

```
baselines: 48 files in design/baselines/redesign/shop/pages-history.visual.spec.ts
run 1: PASS in 42 s (24 passed (40.3s))
run 2: PASS in 38 s (24 passed (36.4s))
run 3: PASS in 41 s (24 passed (39.1s))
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
npx tsc --noEmit -p . (7 s)

npx tsc --noEmit -p . (4 s)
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
