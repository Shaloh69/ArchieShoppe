# Gate: pages/kiosk-buy

2026-11-06T16:18:11.754Z, at e1d78a5 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/kiosk/app/(rebuilt)/buy/page.tsx
client/kiosk/components/buy-code/buy-code-screen.tsx
client/kiosk/components/code-entry/code-entry.css
client/kiosk/components/code-entry/code-entry.tsx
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
npx playwright test qa/tests/works/kiosk/pages-buy.works.spec.ts --project=works-kiosk --reporter=line (19 s)
Running 5 tests using 1 worker
[1/5] [works-kiosk] › qa\tests\works\kiosk\pages-buy.works.spec.ts:33:5 › a paid order: its item and locker on screen, then /buy/success with the DB order; nothing opened
[2/5] [works-kiosk] › qa\tests\works\kiosk\pages-buy.works.spec.ts:61:5 › a wrong code: the reason in words, the boxes clear, typing clears the reason
[3/5] [works-kiosk] › qa\tests\works\kiosk\pages-buy.works.spec.ts:77:5 › an order with a refund requested: the same code says return, and carries REFUND_REQUESTED on
[4/5] [works-kiosk] › qa\tests\works\kiosk\pages-buy.works.spec.ts:93:5 › a USB keyboard types the code and Enter checks it
[5/5] [works-kiosk] › qa\tests\works\kiosk\pages-buy.works.spec.ts:106:5 › the ways out, and the API down
  5 passed (17.1s)
```

## PASS: 6 stable (3 runs)

```
baselines: 10 files in design/baselines/redesign/kiosk/pages-buy.visual.spec.ts
run 1: PASS in 8 s (5 passed (6.1s))
run 2: PASS in 7 s (5 passed (6.0s))
run 3: PASS in 8 s (5 passed (6.1s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-kiosk --project=rd-kiosk-1080 --update-snapshots=none --reporter=line --workers=2 --retries=1 (90 s)
[46/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy-login.visual.spec.ts:36:5 › buy-login refused @pages/kiosk-buy-login
[47/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy-login.visual.spec.ts:46:5 › buy-login busy @pages/kiosk-buy-login
[48/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:38:5 › buy empty @pages/kiosk-buy
[49/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:43:5 › buy typed @pages/kiosk-buy
[50/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:49:5 › buy checking @pages/kiosk-buy
[51/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:58:5 › buy refused @pages/kiosk-buy
[52/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:71:5 › buy accepted @pages/kiosk-buy
[53/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle populated @pages/kiosk-welcome
[54/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle empty @pages/kiosk-welcome
[55/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle error @pages/kiosk-welcome
[56/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle loading @pages/kiosk-welcome
[57/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:26:5 › welcome choose populated @pages/kiosk-welcome
[58/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\sprites-attract-art.visual.spec.ts:8:5 › attract art harness @sprites/attract-art
[59/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\sprites-instruction-art.visual.spec.ts:8:5 › instruction art harness @sprites/instruction-art
  59 passed (1.5m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (11 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (52 s)
├ ○ /sell                                  142 B         103 kB
├ ○ /sell/code                           2.53 kB         396 kB
├ ○ /sell/place                          3.45 kB         393 kB
├ ○ /sell/slot                           3.58 kB         393 kB
└ ○ /welcome                             6.48 kB         166 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.23 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:28580) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/kiosk/hero.ts?id=1793981857626 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\kiosk\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
