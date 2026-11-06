# Gate: pages/kiosk-buy-confirm

2026-11-06T16:55:26.985Z, at 10e9383 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/kiosk/app/(rebuilt)/buy/confirm/page.tsx
client/kiosk/components/buy-confirm/buy-confirm-screen.tsx
client/kiosk/components/buy-confirm/buy-confirm.css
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
npx playwright test qa/tests/works/kiosk/pages-buy-confirm.works.spec.ts --project=works-kiosk --reporter=line (23 s)
Running 6 tests using 1 worker
[1/6] [works-kiosk] › qa\tests\works\kiosk\pages-buy-confirm.works.spec.ts:28:5 › signed out: sign in first
[2/6] [works-kiosk] › qa\tests\works\kiosk\pages-buy-confirm.works.spec.ts:33:5 › the ledger: wallet now minus the price is wallet after
[3/6] [works-kiosk] › qa\tests\works\kiosk\pages-buy-confirm.works.spec.ts:47:5 › Pay: the wallet falls by the price, the order exists, the next screen has its code
[4/6] [works-kiosk] › qa\tests\works\kiosk\pages-buy-confirm.works.spec.ts:72:5 › a short wallet: Pay is disabled and nothing is charged
[5/6] [works-kiosk] › qa\tests\works\kiosk\pages-buy-confirm.works.spec.ts:83:5 › an item someone else bought: said so, nothing charged
[6/6] [works-kiosk] › qa\tests\works\kiosk\pages-buy-confirm.works.spec.ts:94:5 › the API refusing the order: the reason, "Nothing was taken", wallet unchanged
  6 passed (21.3s)
```

## PASS: 6 stable (3 runs)

```
baselines: 12 files in design/baselines/redesign/kiosk/pages-buy-confirm.visual.spec.ts
run 1: PASS in 8 s (6 passed (6.5s))
run 2: PASS in 10 s (6 passed (7.7s))
run 3: PASS in 8 s (6 passed (6.1s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-kiosk --project=rd-kiosk-1080 --update-snapshots=none --reporter=line --workers=2 --retries=1 (109 s)
[64/70] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:38:5 › buy empty @pages/kiosk-buy
[65/70] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:43:5 › buy typed @pages/kiosk-buy
[66/70] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:49:5 › buy checking @pages/kiosk-buy
[67/70] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:58:5 › buy refused @pages/kiosk-buy
[68/70] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:71:5 › buy accepted @pages/kiosk-buy
[69/70] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle populated @pages/kiosk-welcome
[70/70] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle empty @pages/kiosk-welcome
[71/70] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle error @pages/kiosk-welcome
[72/70] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle loading @pages/kiosk-welcome
[73/70] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:26:5 › welcome choose populated @pages/kiosk-welcome
[74/70] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\sprites-attract-art.visual.spec.ts:8:5 › attract art harness @sprites/attract-art
[75/70] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\sprites-instruction-art.visual.spec.ts:8:5 › instruction art harness @sprites/instruction-art
  1 flaky
    [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:50:9 › kiosk — entry screens (directly reachable) › /sell 
  69 passed (1.8m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (7 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (46 s)
├ ○ /sell                                  142 B         103 kB
├ ○ /sell/code                           3.46 kB         395 kB
├ ○ /sell/place                             1 kB         393 kB
├ ○ /sell/slot                           1.12 kB         393 kB
└ ○ /welcome                             4.32 kB         167 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.27 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:28312) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/kiosk/hero.ts?id=1793984096397 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\kiosk\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
