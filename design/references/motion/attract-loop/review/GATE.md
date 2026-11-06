# Gate: motion/attract-loop

2026-11-06T09:43:33.563Z, at fd6480a + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-dribbble-yuhsin-kiosk-attract-frames.png, ref-02-dribbble-simplebank-atm-idle-frames.png
```

## PASS: 2 cited

```
client/kiosk/components/attract-loop/attract-loop.css
client/kiosk/components/attract-loop/attract-loop.tsx
client/kiosk/components/attract-loop/slides.tsx
client/kiosk/harness/motion/attract-loop.tsx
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
npx playwright test qa/tests/works/kiosk/motion-attract-loop.works.spec.ts --project=works-kiosk --reporter=line (14 s)
Running 4 tests using 4 workers
[1/4] [works-kiosk] › qa\tests\works\kiosk\motion-attract-loop.works.spec.ts:12:5 › slides cycle with their entrance, and a touch wakes once
[2/4] [works-kiosk] › qa\tests\works\kiosk\motion-attract-loop.works.spec.ts:55:5 › QA mode holds the first slide
[3/4] [works-kiosk] › qa\tests\works\kiosk\motion-attract-loop.works.spec.ts:37:5 › the start button wakes it by keyboard too
[4/4] [works-kiosk] › qa\tests\works\kiosk\motion-attract-loop.works.spec.ts:45:5 › reduced motion: slides still change, nothing moves
  4 passed (11.4s)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/kiosk/motion-attract-loop.visual.spec.ts
run 1: PASS in 6 s (3 passed (4.6s))
run 2: PASS in 7 s (3 passed (4.2s))
run 3: PASS in 6 s (3 passed (4.1s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-kiosk --project=rd-kiosk-1080 --update-snapshots=none --reporter=line --workers=2 --retries=1 (66 s)
[32/45] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\elements-qr-code.visual.spec.ts:9:5 › qr block harness @elements/qr-code
[33/45] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-attract-loop.visual.spec.ts:8:5 › attract-loop slide-0 @motion/attract-loop
[34/45] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-attract-loop.visual.spec.ts:15:5 › attract-loop slide-1 @motion/attract-loop
[35/45] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-attract-loop.visual.spec.ts:22:5 › attract-loop slide-2 @motion/attract-loop
[36/45] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-capture-countdown.visual.spec.ts:8:5 › capture-countdown frames @motion/capture-countdown
[37/45] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-code-entry-feedback.visual.spec.ts:8:5 › code-entry-feedback frames @motion/code-entry-feedback
[38/45] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-idle-warning.visual.spec.ts:8:5 › idle-warning arrive @motion/idle-warning
[39/45] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-idle-warning.visual.spec.ts:15:5 › idle-warning urgent @motion/idle-warning
[40/45] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-idle-warning.visual.spec.ts:22:5 › idle-warning held-urgent @motion/idle-warning
[41/45] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-screen-transitions.visual.spec.ts:8:5 › screen-transitions frames @motion/screen-transitions
[42/45] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-success-celebration.visual.spec.ts:8:5 › success-celebration frames @motion/success-celebration
[43/45] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-unlock-countdown.visual.spec.ts:8:5 › unlock-countdown frames @motion/unlock-countdown
[44/45] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\sprites-attract-art.visual.spec.ts:8:5 › attract art harness @sprites/attract-art
[45/45] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\sprites-instruction-art.visual.spec.ts:8:5 › instruction art harness @sprites/instruction-art
  45 passed (1.1m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (4 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (31 s)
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
