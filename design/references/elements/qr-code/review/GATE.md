# Gate: elements/qr-code

2026-11-05T21:37:17.819Z, at 276516c + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-antd-qrcode-status.png, ref-02-antd-qrcode-icon.png
```

## PASS: 2 cited

```
client/kiosk/components/qr-code/qr-code.css
client/kiosk/components/qr-code/qr-code.tsx
client/kiosk/harness/elements/qr-code.tsx
client/kiosk/harness/registry.ts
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
npx playwright test qa/tests/works/kiosk/elements-qr-code.works.spec.ts --project=works-kiosk --reporter=line (7 s)
Running 3 tests using 3 workers
[1/3] [works-kiosk] › qa\tests\works\kiosk\elements-qr-code.works.spec.ts:34:7 › qr block › the configured code is the kiosk's shop URL
[2/3] [works-kiosk] › qa\tests\works\kiosk\elements-qr-code.works.spec.ts:43:7 › qr block › without a URL no code is drawn
[3/3] [works-kiosk] › qa\tests\works\kiosk\elements-qr-code.works.spec.ts:21:7 › qr block › each code decodes to exactly its URL, and the short URL is printed under it
  3 passed (4.1s)
```

## PASS: 6 stable (3 runs)

```
baselines: 2 files in design/baselines/redesign/kiosk/elements-qr-code.visual.spec.ts
run 1: PASS in 7 s (1 passed (4.0s))
run 2: PASS in 7 s (1 passed (4.6s))
run 3: PASS in 5 s (1 passed (3.5s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-kiosk --project=rd-kiosk-1080 --update-snapshots=none --reporter=line --workers=2 --retries=1 (47 s)
[1/14] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-keypad.visual.spec.ts:16:5 › keypad harness @components/keypad
[2/14] [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:50:9 › kiosk — entry screens (directly reachable) › /welcome
[3/14] [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:50:9 › kiosk — entry screens (directly reachable) › /buy
[4/14] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-keypad.visual.spec.ts:21:5 › keypad key states and typing @components/keypad
[5/14] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-screen-header.visual.spec.ts:15:5 › screen header harness @components/screen-header
[6/14] [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:50:9 › kiosk — entry screens (directly reachable) › /buy/login
[7/14] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-screen-header.visual.spec.ts:20:5 › screen header back button states @components/screen-header
[8/14] [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:50:9 › kiosk — entry screens (directly reachable) › /sell
[9/14] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\elements-qr-code.visual.spec.ts:9:5 › qr block harness @elements/qr-code
[10/14] [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:50:9 › kiosk — entry screens (directly reachable) › /sell/code
[11/14] [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:50:9 › kiosk — entry screens (directly reachable) › /return
[12/14] [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:60:5 › buy/browse — loading state
[13/14] [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:65:7 › kiosk — /buy deep flow (real throwaway item + buyer) › buy/browse, buy/item, buy/confirm, buy/success
[14/14] [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:135:7 › kiosk — /sell deep flow (real throwaway item) › sell/slot, sell/place
  14 passed (45.4s)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (5 s)

npx tsc --noEmit -p . (5 s)
```

## PASS: 9 build

```
npx next build (36 s)
├ ○ /buy/login                           11.3 kB         401 kB
├ ○ /buy/success                         4.76 kB         394 kB
├ ƒ /harness/[[...item]]                 5.51 kB         120 kB
├ ○ /return                              1.73 kB         395 kB
├ ○ /sell                                  135 B         103 kB
├ ○ /sell/code                           2.56 kB         396 kB
├ ○ /sell/place                          3.54 kB         393 kB
├ ○ /sell/slot                           3.66 kB         393 kB
└ ○ /welcome                             6.71 kB         338 kB
+ First Load JS shared by all             102 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.15 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
