# Gate: components/camera-capture

2026-11-05T21:53:07.466Z, at 6679bbf + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-material-barcode-frame.png, ref-02-material-live-camera.png
```

## PASS: 2 cited

```
client/kiosk/components/camera-capture/camera-capture.css
client/kiosk/components/camera-capture/camera-capture.tsx
client/kiosk/harness/components/camera-capture.tsx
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
npx playwright test qa/tests/works/kiosk/components-camera-capture.works.spec.ts --project=works-kiosk --reporter=line (10 s)
Running 3 tests using 3 workers
[1/3] [works-kiosk] › qa\tests\works\kiosk\components-camera-capture.works.spec.ts:40:7 › camera capture without a camera › the unavailable state finishes without a photo
[2/3] [works-kiosk] › qa\tests\works\kiosk\components-camera-capture.works.spec.ts:15:7 › camera capture with a fake camera › Take photo uploads one frame for the slot's listing
[3/3] [works-kiosk] › qa\tests\works\kiosk\components-camera-capture.works.spec.ts:26:7 › camera capture with a fake camera › a code that is not this locker is refused and nothing is saved
  3 passed (8.3s)
```

## PASS: 6 stable (3 runs)

```
baselines: 10 files in design/baselines/redesign/kiosk/components-camera-capture.visual.spec.ts
run 1: PASS in 9 s (5 passed (7.1s))
run 2: PASS in 10 s (5 passed (6.7s))
run 3: PASS in 10 s (5 passed (7.2s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-kiosk --project=rd-kiosk-1080 --update-snapshots=none --reporter=line --workers=2 --retries=1 (54 s)
[11/24] [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:50:9 › kiosk — entry screens (directly reachable) › /sell/code
[12/24] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-keypad.visual.spec.ts:21:5 › keypad key states and typing @components/keypad
[13/24] [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:50:9 › kiosk — entry screens (directly reachable) › /return
[14/24] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-overlay.visual.spec.ts:9:7 › overlay buy-1 @components/overlay
[15/24] [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:60:5 › buy/browse — loading state
[16/24] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-overlay.visual.spec.ts:9:7 › overlay buy-3 @components/overlay
[17/24] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-overlay.visual.spec.ts:9:7 › overlay buy-4 @components/overlay
[18/24] [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:65:7 › kiosk — /buy deep flow (real throwaway item + buyer) › buy/browse, buy/item, buy/confirm, buy/success
[19/24] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-overlay.visual.spec.ts:9:7 › overlay sell-2 @components/overlay
[20/24] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-overlay.visual.spec.ts:20:5 › overlay closed until asked @components/overlay
[21/24] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-screen-header.visual.spec.ts:15:5 › screen header harness @components/screen-header
[22/24] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-screen-header.visual.spec.ts:20:5 › screen header back button states @components/screen-header
[23/24] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\elements-qr-code.visual.spec.ts:9:5 › qr block harness @elements/qr-code
[24/24] [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:135:7 › kiosk — /sell deep flow (real throwaway item) › sell/slot, sell/place
  24 passed (50.9s)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (5 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (32 s)
├ ○ /sell                                  135 B         103 kB
├ ○ /sell/code                           2.56 kB         396 kB
├ ○ /sell/place                          3.54 kB         393 kB
├ ○ /sell/slot                           3.66 kB         393 kB
└ ○ /welcome                             6.63 kB         338 kB
+ First Load JS shared by all             102 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.15 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:28716) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/kiosk/hero.ts?id=1793915567749 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\kiosk\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
