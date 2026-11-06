# Gate: pages/kiosk-welcome

2026-11-06T15:38:40.384Z, at 5dfb4f5 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/kiosk/app/(rebuilt)/layout.tsx
client/kiosk/app/(rebuilt)/rebuilt.css
client/kiosk/app/(rebuilt)/welcome/page.tsx
client/kiosk/components/welcome/slides.tsx
client/kiosk/components/welcome/welcome-screen.tsx
client/kiosk/components/welcome/welcome.css
client/kiosk/styles/kiosk-scale.css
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
npx playwright test qa/tests/works/kiosk/pages-welcome.works.spec.ts --project=works-kiosk --reporter=line (16 s)
Running 5 tests using 5 workers
[1/5] [works-kiosk] › qa\tests\works\kiosk\pages-welcome.works.spec.ts:87:5 › a touch brings up the tasks; each opens its flow; back to the start, by button and after 30 s
[2/5] [works-kiosk] › qa\tests\works\kiosk\pages-welcome.works.spec.ts:129:5 › a session the refresh cookie restores on reload is signed out here
[3/5] [works-kiosk] › qa\tests\works\kiosk\pages-welcome.works.spec.ts:27:5 › the locker strip is the DB: words, the free count, and an admin change
[4/5] [works-kiosk] › qa\tests\works\kiosk\pages-welcome.works.spec.ts:56:5 › the attract loop shows the admin slides, in order, and follows a switched-off row
[5/5] [works-kiosk] › qa\tests\works\kiosk\pages-welcome.works.spec.ts:153:5 › the API failing: the strip says so and the tasks still work
  5 passed (14.1s)
```

## PASS: 6 stable (3 runs)

```
baselines: 10 files in design/baselines/redesign/kiosk/pages-welcome.visual.spec.ts
run 1: PASS in 7 s (5 passed (5.4s))
run 2: PASS in 7 s (5 passed (4.9s))
run 3: PASS in 7 s (5 passed (5.1s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-kiosk --project=rd-kiosk-1080 --update-snapshots=none --reporter=line --workers=2 --retries=1 (86 s)
[36/49] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-code-entry-feedback.visual.spec.ts:8:5 › code-entry-feedback frames @motion/code-entry-feedback
[37/49] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-idle-warning.visual.spec.ts:8:5 › idle-warning arrive @motion/idle-warning
[38/49] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-idle-warning.visual.spec.ts:15:5 › idle-warning urgent @motion/idle-warning
[39/49] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-idle-warning.visual.spec.ts:22:5 › idle-warning held-urgent @motion/idle-warning
[40/49] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-screen-transitions.visual.spec.ts:8:5 › screen-transitions frames @motion/screen-transitions
[41/49] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-success-celebration.visual.spec.ts:8:5 › success-celebration frames @motion/success-celebration
[42/49] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\motion-unlock-countdown.visual.spec.ts:8:5 › unlock-countdown frames @motion/unlock-countdown
[43/49] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle populated @pages/kiosk-welcome
[44/49] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle empty @pages/kiosk-welcome
[45/49] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle error @pages/kiosk-welcome
[46/49] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle loading @pages/kiosk-welcome
[47/49] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:26:5 › welcome choose populated @pages/kiosk-welcome
[48/49] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\sprites-attract-art.visual.spec.ts:8:5 › attract art harness @sprites/attract-art
[49/49] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\sprites-instruction-art.visual.spec.ts:8:5 › instruction art harness @sprites/instruction-art
  49 passed (1.4m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (11 s)

npx tsc --noEmit -p . (5 s)
```

## PASS: 9 build

```
npx next build (46 s)
├ ○ /sell                                  142 B         103 kB
├ ○ /sell/code                           2.56 kB         396 kB
├ ○ /sell/place                          3.54 kB         393 kB
├ ○ /sell/slot                           3.67 kB         393 kB
└ ○ /welcome                             46.8 kB         166 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.22 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:3092) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/kiosk/hero.ts?id=1793979492847 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\kiosk\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
