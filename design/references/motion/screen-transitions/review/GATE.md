# Gate: motion/screen-transitions

2026-11-06T09:35:47.870Z, at 21d7a2c + uncommitted changes. Verdict: **FAIL**

## PASS: 1 references

```
3 refs: ref-01-m2-shared-axis-x-frames.png, ref-02-m2-fade-through-frames.png, ref-03-dribbble-yuhsin-kiosk-pin-flow-frames.png
```

## PASS: 2 cited

```
client/kiosk/components/screen-transition/screen-transition.css
client/kiosk/components/screen-transition/screen-transition.tsx
client/kiosk/harness/motion/screen-transitions.tsx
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
npx playwright test qa/tests/works/kiosk/motion-screen-transitions.works.spec.ts --project=works-kiosk --reporter=line (6 s)
Running 2 tests using 2 workers
[1/2] [works-kiosk] › qa\tests\works\kiosk\motion-screen-transitions.works.spec.ts:13:5 › forward, back, browser back and reset each get their own motion, and focus lands on the heading
[2/2] [works-kiosk] › qa\tests\works\kiosk\motion-screen-transitions.works.spec.ts:54:5 › reduced motion: the screen changes without moving
  2 passed (4.9s)
```

## PASS: 6 stable (3 runs)

```
baselines: 2 files in design/baselines/redesign/kiosk/motion-screen-transitions.visual.spec.ts
run 1: PASS in 5 s (1 passed (3.1s))
run 2: PASS in 5 s (1 passed (3.3s))
run 3: PASS in 5 s (1 passed (3.1s))
```

## FAIL: 7 suite

```
npx playwright test --project=visual-kiosk --project=rd-kiosk-1080 --update-snapshots=none --reporter=line --workers=2 --retries=1 (63 s)
    Received: design\screenshots\test-runs\sprites-attract-art.visual-attract-art-harness-rd-kiosk-1080-retry1\kiosk-sprites-attract-art-actual.png
    Diff:     design\screenshots\test-runs\sprites-attract-art.visual-attract-art-harness-rd-kiosk-1080-retry1\kiosk-sprites-attract-art-diff.png
    ────────────────────────────────────────────────────────────────────────────────────────────────
    attachment #2: screenshot (image/png) ──────────────────────────────────────────────────────────
    design\screenshots\test-runs\sprites-attract-art.visual-attract-art-harness-rd-kiosk-1080-retry1\test-failed-1.png
    ────────────────────────────────────────────────────────────────────────────────────────────────
    Error Context: design\screenshots\test-runs\sprites-attract-art.visual-attract-art-harness-rd-kiosk-1080-retry1\error-context.md
    attachment #4: trace (application/zip) ─────────────────────────────────────────────────────────
    design\screenshots\test-runs\sprites-attract-art.visual-attract-art-harness-rd-kiosk-1080-retry1\trace.zip
    Usage:
        npx playwright show-trace design\screenshots\test-runs\sprites-attract-art.visual-attract-art-harness-rd-kiosk-1080-retry1\trace.zip
    ────────────────────────────────────────────────────────────────────────────────────────────────
  1 failed
    [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\sprites-attract-art.visual.spec.ts:8:5 › attract art harness @sprites/attract-art 
  44 passed (1.0m)
```

## FAIL: 8 typecheck

```
npx tsc --noEmit -p . (3 s)

npx tsc --noEmit -p . (3 s)
qa/tests/works/kiosk/motion-capture-countdown.works.spec.ts(20,29): error TS2488: Type 'NodeListOf<Element>' must have a '[Symbol.iterator]()' method that returns an iterator.
qa/tests/works/kiosk/motion-capture-countdown.works.spec.ts(20,103): error TS7006: Parameter 'a' implicitly has an 'any' type.
qa/tests/works/kiosk/motion-capture-countdown.works.spec.ts(24,43): error TS2488: Type 'NodeList' must have a '[Symbol.iterator]()' method that returns an iterator.
```

## PASS: 9 build

```
npx next build (27 s)
├ ○ /sell                                  135 B         103 kB
├ ○ /sell/code                           2.56 kB         397 kB
├ ○ /sell/place                          3.54 kB         394 kB
├ ○ /sell/slot                           3.67 kB         394 kB
└ ○ /welcome                             6.64 kB         338 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.17 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:18484) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/kiosk/hero.ts?id=1793957731029 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\kiosk\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
