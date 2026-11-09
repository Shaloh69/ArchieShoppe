# Gate: pages/shop-refunds-new

2026-11-09T22:27:50.345Z, at e414767 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/shop/app/(rebuilt)/refunds/new/page.tsx
client/shop/components/shop-refunds-new/shop-refunds-new.css
client/shop/components/shop-refunds-new/shop-refunds-new.tsx
client/shop/harness/pages/shop-refunds-new.tsx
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
npx playwright test qa/tests/works/shop/pages-refunds-new.works.spec.ts --project=works-shop --reporter=line (35 s)
Running 6 tests using 1 worker
[1/6] [works-shop] › qa\tests\works\shop\pages-refunds-new.works.spec.ts:17:7 › refund request › signed out shows the log-in gate
[2/6] [works-shop] › qa\tests\works\shop\pages-refunds-new.works.spec.ts:22:7 › refund request › no order chosen
[3/6] [works-shop] › qa\tests\works\shop\pages-refunds-new.works.spec.ts:28:7 › refund request › someone else's order is not found
[4/6] [works-shop] › qa\tests\works\shop\pages-refunds-new.works.spec.ts:39:7 › refund request › a short reason is refused with nothing sent
[5/6] [works-shop] › qa\tests\works\shop\pages-refunds-new.works.spec.ts:55:7 › refund request › a valid request creates the refund and the page shows the API amount; asking again is not offered
[6/6] [works-shop] › qa\tests\works\shop\pages-refunds-new.works.spec.ts:80:7 › refund request › a request with a kind, a photo and a video: all stored, and both order cards show the reason
  6 passed (33.7s)
```

## PASS: 6 stable (3 runs)

```
baselines: 42 files in design/baselines/redesign/shop/pages-refunds-new.visual.spec.ts
run 1: PASS in 32 s (21 passed (30.4s))
run 2: PASS in 37 s (21 passed (35.1s))
run 3: PASS in 37 s (21 passed (35.9s))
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
npx tsc --noEmit -p . (13 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (44 s)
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
(node:7368) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1794263241273 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
