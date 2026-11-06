# Gate: pages/kiosk-sell-code

2026-11-06T17:33:43.286Z, at eaa9876 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/kiosk/app/(rebuilt)/sell/code/page.tsx
client/kiosk/components/sell-code/sell-code-screen.tsx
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
npx playwright test qa/tests/works/kiosk/pages-sell-code.works.spec.ts --project=works-kiosk --reporter=line (11 s)
Running 5 tests using 1 worker
[1/5] [works-kiosk] › qa\tests\works\kiosk\pages-sell-code.works.spec.ts:31:5 › an approved listing: its item, locker and days on screen, then /sell/slot with the DB item; nothing opened
[2/5] [works-kiosk] › qa\tests\works\kiosk\pages-sell-code.works.spec.ts:59:5 › a wrong code: the reason in words, the boxes clear, typing clears the reason
[3/5] [works-kiosk] › qa\tests\works\kiosk\pages-sell-code.works.spec.ts:74:5 › a USB keyboard types the code and Enter checks it
[4/5] [works-kiosk] › qa\tests\works\kiosk\pages-sell-code.works.spec.ts:86:5 › the ways out, and the API down
[5/5] [works-kiosk] › qa\tests\works\kiosk\pages-sell-code.works.spec.ts:102:5 › /sell redirects to /sell/code
  5 passed (10.0s)
```

## PASS: 6 stable (3 runs)

```
baselines: 10 files in design/baselines/redesign/kiosk/pages-sell-code.visual.spec.ts
run 1: PASS in 9 s (5 passed (7.0s))
run 2: PASS in 9 s (5 passed (7.0s))
run 3: PASS in 8 s (5 passed (6.4s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-kiosk --project=rd-kiosk-1080 --update-snapshots=none --reporter=line --workers=2 --retries=1 (104 s)
[68/81] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:58:5 › buy refused @pages/kiosk-buy
[69/81] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:71:5 › buy accepted @pages/kiosk-buy
[70/81] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-sell-code.visual.spec.ts:38:5 › sell-code empty @pages/kiosk-sell-code
[71/81] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-sell-code.visual.spec.ts:43:5 › sell-code typed @pages/kiosk-sell-code
[72/81] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-sell-code.visual.spec.ts:49:5 › sell-code checking @pages/kiosk-sell-code
[73/81] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-sell-code.visual.spec.ts:58:5 › sell-code refused @pages/kiosk-sell-code
[74/81] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-sell-code.visual.spec.ts:68:5 › sell-code accepted @pages/kiosk-sell-code
[75/81] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle populated @pages/kiosk-welcome
[76/81] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle empty @pages/kiosk-welcome
[77/81] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle error @pages/kiosk-welcome
[78/81] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle loading @pages/kiosk-welcome
[79/81] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:26:5 › welcome choose populated @pages/kiosk-welcome
[80/81] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\sprites-attract-art.visual.spec.ts:8:5 › attract art harness @sprites/attract-art
[81/81] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\sprites-instruction-art.visual.spec.ts:8:5 › instruction art harness @sprites/instruction-art
  81 passed (1.7m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (6 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (27 s)
├ ○ /buy/login                             277 B         164 kB
├ ○ /buy/success                         3.18 kB         167 kB
├ ƒ /harness/[[...item]]                 13.9 kB         369 kB
├ ○ /return                              2.66 kB         394 kB
├ ○ /sell                                  142 B         103 kB
├ ○ /sell/code                           1.04 kB         152 kB
├ ○ /sell/place                            853 B         393 kB
├ ○ /sell/slot                             976 B         393 kB
└ ○ /welcome                             6.47 kB         166 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.25 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
