# Gate: pages/kiosk-buy-item-id

2026-11-06T16:43:34.970Z, at 375045a + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/kiosk/components/buy-item/buy-item-screen.tsx
client/kiosk/components/buy-item/buy-item.css
client/kiosk/app/(rebuilt)/buy/item/[id]/page.tsx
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
npx playwright test qa/tests/works/kiosk/pages-buy-item-id.works.spec.ts --project=works-kiosk --reporter=line (22 s)
Running 6 tests using 1 worker
[1/6] [works-kiosk] › qa\tests\works\kiosk\pages-buy-item-id.works.spec.ts:22:5 › signed out: sign in first
[2/6] [works-kiosk] › qa\tests\works\kiosk\pages-buy-item-id.works.spec.ts:27:5 › the facts are the API's, the rows add up, and the wallet before and after is the buyer's
[3/6] [works-kiosk] › qa\tests\works\kiosk\pages-buy-item-id.works.spec.ts:49:5 › a wallet that covers it: Buy goes to confirm for this item
[4/6] [works-kiosk] › qa\tests\works\kiosk\pages-buy-item-id.works.spec.ts:60:5 › a short wallet: Buy is disabled and the shortfall is stated
[5/6] [works-kiosk] › qa\tests\works\kiosk\pages-buy-item-id.works.spec.ts:72:5 › no longer for sale: said so, and Back to all items goes to the list
[6/6] [works-kiosk] › qa\tests\works\kiosk\pages-buy-item-id.works.spec.ts:84:5 › the item failing to load: the error, and Try again recovers
  6 passed (20.6s)
```

## PASS: 6 stable (3 runs)

```
baselines: 10 files in design/baselines/redesign/kiosk/pages-buy-item-id.visual.spec.ts
run 1: PASS in 7 s (5 passed (5.9s))
run 2: PASS in 8 s (5 passed (6.3s))
run 3: PASS in 8 s (5 passed (5.9s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-kiosk --project=rd-kiosk-1080 --update-snapshots=none --reporter=line --workers=2 --retries=1 (99 s)
[58/64] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:38:5 › buy empty @pages/kiosk-buy
[59/64] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:43:5 › buy typed @pages/kiosk-buy
[60/64] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:49:5 › buy checking @pages/kiosk-buy
[61/64] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:58:5 › buy refused @pages/kiosk-buy
[62/64] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:71:5 › buy accepted @pages/kiosk-buy
[63/64] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle populated @pages/kiosk-welcome
[64/64] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle empty @pages/kiosk-welcome
[65/64] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle error @pages/kiosk-welcome
[66/64] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle loading @pages/kiosk-welcome
[67/64] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:26:5 › welcome choose populated @pages/kiosk-welcome
[68/64] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\sprites-attract-art.visual.spec.ts:8:5 › attract art harness @sprites/attract-art
[69/64] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\sprites-instruction-art.visual.spec.ts:8:5 › instruction art harness @sprites/instruction-art
  1 flaky
    [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:50:9 › kiosk — entry screens (directly reachable) › /sell 
  63 passed (1.6m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (6 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (34 s)
├ ○ /buy/login                             277 B         164 kB
├ ○ /buy/success                         2.27 kB         394 kB
├ ƒ /harness/[[...item]]                 13.9 kB         369 kB
├ ○ /return                              2.78 kB         395 kB
├ ○ /sell                                  142 B         103 kB
├ ○ /sell/code                           3.46 kB         395 kB
├ ○ /sell/place                             1 kB         393 kB
├ ○ /sell/slot                           1.12 kB         393 kB
└ ○ /welcome                             6.48 kB         166 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.24 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
