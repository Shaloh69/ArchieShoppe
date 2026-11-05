# Gate: components/keypad

2026-11-05T21:23:59.487Z, at 8c3d76b + uncommitted changes. Verdict: **FAIL**

## PASS: 1 references

```
2 refs: ref-01-kioskboard-keyboard.png, ref-02-kioskboard-material.png
```

## PASS: 2 cited

```
client/kiosk/components/keypad/keypad.css
client/kiosk/components/keypad/keypad.tsx
client/kiosk/harness/components/keypad.tsx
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
npx playwright test qa/tests/works/kiosk/components-keypad.works.spec.ts --project=works-kiosk --reporter=line (10 s)
Running 4 tests using 4 workers
[1/4] [works-kiosk] › qa\tests\works\kiosk\components-keypad.works.spec.ts:13:7 › keypad › the real pickup code typed on the keys is the API's order
[2/4] [works-kiosk] › qa\tests\works\kiosk\components-keypad.works.spec.ts:43:7 › keypad › Delete and Clear edit; six is the most
[3/4] [works-kiosk] › qa\tests\works\kiosk\components-keypad.works.spec.ts:57:7 › keypad › a USB keyboard types only the code alphabet; Backspace, Escape and Enter work
[4/4] [works-kiosk] › qa\tests\works\kiosk\components-keypad.works.spec.ts:33:7 › keypad › a wrong code is refused with the API's message and kept to correct
  4 passed (7.4s)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/kiosk/components-keypad.visual.spec.ts
run 1: PASS in 8 s (2 passed (5.3s))
run 2: PASS in 6 s (2 passed (4.8s))
run 3: PASS in 7 s (2 passed (4.8s))
```

## FAIL: 7 suite

```
npx playwright test --project=visual-kiosk --project=rd-kiosk-1080 --update-snapshots=none --reporter=line --workers=2 --retries=1 (54 s)
    ────────────────────────────────────────────────────────────────────────────────────────────────
    attachment #2: screenshot (image/png) ──────────────────────────────────────────────────────────
    design\screenshots\test-runs\kiosk-visual-kiosk-—-buy-d-23127-tem-buy-confirm-buy-success-visual-kiosk\test-failed-1.png
    ────────────────────────────────────────────────────────────────────────────────────────────────
    Error Context: design\screenshots\test-runs\kiosk-visual-kiosk-—-buy-d-23127-tem-buy-confirm-buy-success-visual-kiosk\error-context.md
[17/11] (retries) [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:50:9 › kiosk — entry screens (directly reachable) › /sell/code (retry #1)
[18/11] (retries) [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:50:9 › kiosk — entry screens (directly reachable) › /return (retry #1)
[19/11] (retries) [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:60:5 › buy/browse — loading state (retry #1)
[20/11] (retries) [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:130:7 › kiosk — /sell deep flow (real throwaway item) › sell/slot, sell/place (retry #1)
  1 failed
    [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:65:7 › kiosk — /buy deep flow (real throwaway item + buyer) › buy/browse, buy/item, buy/confirm, buy/success 
  1 flaky
    [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:50:9 › kiosk — entry screens (directly reachable) › /sell 
  1 did not run
  8 passed (51.4s)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (7 s)

npx tsc --noEmit -p . (5 s)
```

## PASS: 9 build

```
npx next build (57 s)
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
(node:18232) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/kiosk/hero.ts?id=1793913807517 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\kiosk\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
