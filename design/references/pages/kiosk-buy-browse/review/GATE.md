# Gate: pages/kiosk-buy-browse

2026-11-06T16:24:55.593Z, at e1d78a5 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/kiosk/app/(rebuilt)/buy/browse/page.tsx
client/kiosk/components/buy-browse/buy-browse-screen.tsx
client/kiosk/components/buy-browse/buy-browse.css
client/kiosk/components/buy-login/arrival-sign-in.ts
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
npx playwright test qa/tests/works/kiosk/pages-buy-browse.works.spec.ts --project=works-kiosk --reporter=line (30 s)
Running 5 tests using 1 worker
[1/5] [works-kiosk] › qa\tests\works\kiosk\pages-buy-browse.works.spec.ts:28:5 › signed out: sign in first
[2/5] [works-kiosk] › qa\tests\works\kiosk\pages-buy-browse.works.spec.ts:33:5 › signed in: the API rows in order, their lockers and prices, and what the wallet covers
[3/5] [works-kiosk] › qa\tests\works\kiosk\pages-buy-browse.works.spec.ts:56:5 › category counts are the summary; a category and Cheapest are the API rows
[4/5] [works-kiosk] › qa\tests\works\kiosk\pages-buy-browse.works.spec.ts:81:5 › a row opens its item; Sign out ends the session
[5/5] [works-kiosk] › qa\tests\works\kiosk\pages-buy-browse.works.spec.ts:94:5 › the listings failing: said so, and Try again recovers
  5 passed (27.8s)
```

## PASS: 6 stable (3 runs)

```
baselines: 8 files in design/baselines/redesign/kiosk/pages-buy-browse.visual.spec.ts
run 1: PASS in 7 s (4 passed (5.3s))
run 2: PASS in 7 s (4 passed (5.3s))
run 3: PASS in 7 s (4 passed (5.5s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-kiosk --project=rd-kiosk-1080 --update-snapshots=none --reporter=line --workers=2 --retries=1 (102 s)
[53/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:38:5 › buy empty @pages/kiosk-buy
[54/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:43:5 › buy typed @pages/kiosk-buy
[55/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:49:5 › buy checking @pages/kiosk-buy
[56/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:58:5 › buy refused @pages/kiosk-buy
[57/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:71:5 › buy accepted @pages/kiosk-buy
[58/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle populated @pages/kiosk-welcome
[59/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle empty @pages/kiosk-welcome
[60/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle error @pages/kiosk-welcome
[61/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle loading @pages/kiosk-welcome
[62/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:26:5 › welcome choose populated @pages/kiosk-welcome
[63/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\sprites-attract-art.visual.spec.ts:8:5 › attract art harness @sprites/attract-art
[64/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\sprites-instruction-art.visual.spec.ts:8:5 › instruction art harness @sprites/instruction-art
  1 flaky
    [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:50:9 › kiosk — entry screens (directly reachable) › /sell 
  58 passed (1.7m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (6 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (43 s)
├ ○ /buy/login                             277 B         164 kB
├ ○ /buy/success                         4.67 kB         394 kB
├ ƒ /harness/[[...item]]                 13.9 kB         369 kB
├ ○ /return                              1.72 kB         395 kB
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
```
