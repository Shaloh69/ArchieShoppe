# Gate: motion/idle-warning

2026-11-06T14:23:13.067Z, at 366e098 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-dribbble-session-expire-frames.png, ref-02-dribbble-payment-expiry-bar-frames.png
```

## PASS: 2 cited

```
client/kiosk/components/idle-prompt/idle-prompt.css
client/kiosk/components/idle-prompt/idle-prompt.tsx
client/kiosk/components/unithrift/kiosk-idle-guard.tsx
client/kiosk/harness/motion/idle-warning.tsx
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
npx playwright test qa/tests/works/kiosk/motion-idle-warning.works.spec.ts --project=works-kiosk --reporter=line (7 s)
Running 3 tests using 3 workers
[1/3] [works-kiosk] › qa\tests\works\kiosk\motion-idle-warning.works.spec.ts:12:5 › the prompt dims in, rises, ticks, and the last five pulse red
[2/3] [works-kiosk] › qa\tests\works\kiosk\motion-idle-warning.works.spec.ts:49:5 › reduced motion: the prompt and its count, nothing moves
[3/3] [works-kiosk] › qa\tests\works\kiosk\motion-idle-warning.works.spec.ts:64:5 › wired into the kiosk: a real route warns at 30 s and returns to /welcome at 45 s
  3 passed (5.9s)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/kiosk/motion-idle-warning.visual.spec.ts
run 1: PASS in 6 s (3 passed (4.0s))
run 2: PASS in 5 s (3 passed (3.8s))
run 3: PASS in 5 s (3 passed (3.8s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-kiosk --project=rd-kiosk-1080 --update-snapshots=none --reporter=line --workers=2 --retries=1 (69 s)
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
npx tsc --noEmit -p . (5 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (29 s)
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
(node:22136) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/kiosk/hero.ts?id=1793974974007 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\kiosk\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
