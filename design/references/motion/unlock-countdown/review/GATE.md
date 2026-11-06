# Gate: motion/unlock-countdown

2026-11-06T10:00:47.478Z, at 6d097a6 + uncommitted changes. Verdict: **FAIL**

## PASS: 1 references

```
2 refs: ref-01-dribbble-countdown-drain-frames.png, ref-02-dribbble-negi-ring-timer-frames.png
```

## PASS: 2 cited

```
client/kiosk/components/locker-unlock/locker-unlock.css
client/kiosk/components/locker-unlock/locker-unlock.tsx
client/kiosk/harness/motion/unlock-countdown.tsx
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
npx playwright test qa/tests/works/kiosk/motion-unlock-countdown.works.spec.ts --project=works-kiosk --reporter=line (5 s)
Running 2 tests using 2 workers
[1/2] [works-kiosk] › qa\tests\works\kiosk\motion-unlock-countdown.works.spec.ts:14:5 › open swells, each second ticks in, the arc drains
[2/2] [works-kiosk] › qa\tests\works\kiosk\motion-unlock-countdown.works.spec.ts:44:5 › reduced motion: the numbers count, nothing moves
  2 passed (3.4s)
```

## FAIL: 6 stable (3 runs)

```
baselines: 2 files in design/baselines/redesign/kiosk/motion-unlock-countdown.visual.spec.ts
run 1: FAIL in 5 s (1 failed)
    Error: expect(page).toHaveScreenshot(expected) failed
    Expected: design\baselines\redesign\kiosk\motion-unlock-countdown.visual.spec.ts\kiosk-motion-unlock-countdown-frames-rd-kiosk-1080.png
    design\screenshots\test-runs\motion-unlock-countdown.visual-unlock-countdown-frames-rd-kiosk-1080\test-failed-1.png
    Error Context: design\screenshots\test-runs\motion-unlock-countdown.visual-unlock-countdown-frames-rd-kiosk-1080\error-context.md
  1 failed
```

## FAIL: 7 suite

```
npx playwright test --project=visual-kiosk --project=rd-kiosk-1080 --update-snapshots=none --reporter=line --workers=2 --retries=1 (125 s)
    [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-screen-header.visual.spec.ts:15:5 › screen header harness @components/screen-header 
    [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-screen-header.visual.spec.ts:20:5 › screen header back button states @components/screen-header 
    [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\elements-qr-code.visual.spec.ts:9:5 › qr block harness @elements/qr-code 
    [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-attract-loop.visual.spec.ts:8:5 › attract-loop slide-0 @motion/attract-loop 
    [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-attract-loop.visual.spec.ts:15:5 › attract-loop slide-1 @motion/attract-loop 
    [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-attract-loop.visual.spec.ts:22:5 › attract-loop slide-2 @motion/attract-loop 
    [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-capture-countdown.visual.spec.ts:8:5 › capture-countdown frames @motion/capture-countdown 
    [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-code-entry-feedback.visual.spec.ts:8:5 › code-entry-feedback frames @motion/code-entry-feedback 
    [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-idle-warning.visual.spec.ts:8:5 › idle-warning arrive @motion/idle-warning 
    [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-idle-warning.visual.spec.ts:15:5 › idle-warning urgent @motion/idle-warning 
    [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-screen-transitions.visual.spec.ts:8:5 › screen-transitions frames @motion/screen-transitions 
    [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-success-celebration.visual.spec.ts:8:5 › success-celebration frames @motion/success-celebration 
    [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-unlock-countdown.visual.spec.ts:8:5 › unlock-countdown frames @motion/unlock-countdown 
    [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\sprites-instruction-art.visual.spec.ts:8:5 › instruction art harness @sprites/instruction-art 
  16 passed (2.1m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (3 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (20 s)
├ ○ /buy/login                           11.3 kB         401 kB
├ ○ /buy/success                         4.77 kB         395 kB
├ ƒ /harness/[[...item]]                 14.9 kB         305 kB
├ ○ /return                              1.73 kB         396 kB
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
```
