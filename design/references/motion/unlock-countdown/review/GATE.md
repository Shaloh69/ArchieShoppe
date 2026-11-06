# Gate: motion/unlock-countdown

2026-11-06T09:42:25.648Z, at fd6480a + uncommitted changes. Verdict: **FAIL**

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
  2 passed (2.5s)
```

## PASS: 6 stable (3 runs)

```
baselines: 2 files in design/baselines/redesign/kiosk/motion-unlock-countdown.visual.spec.ts
run 1: PASS in 5 s (1 passed (3.6s))
run 2: PASS in 6 s (1 passed (3.8s))
run 3: PASS in 5 s (1 passed (3.5s))
```

## FAIL: 7 suite

```
npx playwright test --project=visual-kiosk --project=rd-kiosk-1080 --update-snapshots=none --reporter=line --workers=2 --retries=1 (86 s)
[45/45] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-capture-countdown.visual.spec.ts:8:5 › capture-countdown frames @motion/capture-countdown
[46/45] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-code-entry-feedback.visual.spec.ts:8:5 › code-entry-feedback frames @motion/code-entry-feedback
[47/45] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-idle-warning.visual.spec.ts:8:5 › idle-warning arrive @motion/idle-warning
[48/45] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-idle-warning.visual.spec.ts:15:5 › idle-warning urgent @motion/idle-warning
[49/45] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-idle-warning.visual.spec.ts:22:5 › idle-warning held-urgent @motion/idle-warning
[50/45] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-screen-transitions.visual.spec.ts:8:5 › screen-transitions frames @motion/screen-transitions
[51/45] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-success-celebration.visual.spec.ts:8:5 › success-celebration frames @motion/success-celebration
[52/45] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-unlock-countdown.visual.spec.ts:8:5 › unlock-countdown frames @motion/unlock-countdown
[53/45] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\sprites-attract-art.visual.spec.ts:8:5 › attract art harness @sprites/attract-art
[54/45] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\sprites-instruction-art.visual.spec.ts:8:5 › instruction art harness @sprites/instruction-art
  1 failed
    [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:135:7 › kiosk — /sell deep flow (real throwaway item) › sell/slot, sell/place 
  1 flaky
    [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:50:9 › kiosk — entry screens (directly reachable) › /sell 
  43 passed (1.4m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (4 s)

npx tsc --noEmit -p . (5 s)
```

## PASS: 9 build

```
npx next build (29 s)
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
