# Gate: pages/kiosk-buy-success

2026-11-06T17:19:16.296Z, at 0f5cff3 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/kiosk/app/(rebuilt)/buy/success/page.tsx
client/kiosk/components/buy-success/buy-success-screen.tsx
client/kiosk/components/buy-success/buy-success.css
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
npx playwright test qa/tests/works/kiosk/pages-buy-success.works.spec.ts --project=works-kiosk --reporter=line (15 s)
Running 6 tests using 1 worker
[1/6] [works-kiosk] › qa\tests\works\kiosk\pages-buy-success.works.spec.ts:29:5 › a real paid order: its item, locker and code on screen; nothing sent to the board
[2/6] [works-kiosk] › qa\tests\works\kiosk\pages-buy-success.works.spec.ts:43:5 › Open locker sends the real code; no board here, so unreachable and the order stays HELD
[3/6] [works-kiosk] › qa\tests\works\kiosk\pages-buy-success.works.spec.ts:56:5 › the board answers: the 5 s window, then Item taken and the countdown back to /welcome
[4/6] [works-kiosk] › qa\tests\works\kiosk\pages-buy-success.works.spec.ts:75:5 › a return: put it back, then Continue to photo carries the order to /return
[5/6] [works-kiosk] › qa\tests\works\kiosk\pages-buy-success.works.spec.ts:86:5 › no order in the URL: said so
[6/6] [works-kiosk] › qa\tests\works\kiosk\pages-buy-success.works.spec.ts:93:5 › Leave without opening goes to /welcome; the order stays HELD
  6 passed (13.3s)
```

## PASS: 6 stable (3 runs)

```
baselines: 16 files in design/baselines/redesign/kiosk/pages-buy-success.visual.spec.ts
run 1: PASS in 12 s (8 passed (10.1s))
run 2: PASS in 10 s (8 passed (8.4s))
run 3: PASS in 10 s (8 passed (8.6s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-kiosk --project=rd-kiosk-1080 --update-snapshots=none --reporter=line --workers=2 --retries=1 (109 s)
[65/78] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy-success.visual.spec.ts:26:7 › buy-success goodbye @pages/kiosk-buy-success
[66/78] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy-success.visual.spec.ts:26:7 › buy-success unavailable @pages/kiosk-buy-success
[67/78] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:38:5 › buy empty @pages/kiosk-buy
[68/78] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:43:5 › buy typed @pages/kiosk-buy
[69/78] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:49:5 › buy checking @pages/kiosk-buy
[70/78] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:58:5 › buy refused @pages/kiosk-buy
[71/78] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:71:5 › buy accepted @pages/kiosk-buy
[72/78] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle populated @pages/kiosk-welcome
[73/78] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle empty @pages/kiosk-welcome
[74/78] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle error @pages/kiosk-welcome
[75/78] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle loading @pages/kiosk-welcome
[76/78] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:26:5 › welcome choose populated @pages/kiosk-welcome
[77/78] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\sprites-attract-art.visual.spec.ts:8:5 › attract art harness @sprites/attract-art
[78/78] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\sprites-instruction-art.visual.spec.ts:8:5 › instruction art harness @sprites/instruction-art
  78 passed (1.8m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (6 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (37 s)
├ ○ /buy/login                             277 B         164 kB
├ ○ /buy/success                         3.18 kB         167 kB
├ ƒ /harness/[[...item]]                 14.8 kB         369 kB
├ ○ /return                              2.78 kB         394 kB
├ ○ /sell                                  142 B         103 kB
├ ○ /sell/code                           3.45 kB         395 kB
├ ○ /sell/place                            996 B         392 kB
├ ○ /sell/slot                           1.12 kB         392 kB
└ ○ /welcome                             4.23 kB         167 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.25 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
