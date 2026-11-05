# Gate: components/idle-prompt

2026-11-05T22:21:40.982Z, at a000283 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-hmrc-timeout-dialog.png, ref-02-antd-modal-countdown.png
```

## PASS: 2 cited

```
client/kiosk/components/idle-prompt/idle-prompt.css
client/kiosk/components/idle-prompt/idle-prompt.tsx
client/kiosk/harness/components/idle-prompt.tsx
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
npx playwright test qa/tests/works/kiosk/components-idle-prompt.works.spec.ts --project=works-kiosk --reporter=line (7 s)
Running 2 tests using 2 workers
[1/2] [works-kiosk] › qa\tests\works\kiosk\components-idle-prompt.works.spec.ts:17:5 › the warning comes at 30 s, counts 15, and Stay restarts
[2/2] [works-kiosk] › qa\tests\works\kiosk\components-idle-prompt.works.spec.ts:33:5 › a touch delays it; zero times out exactly once; Start over ends at once
  2 passed (5.7s)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/kiosk/components-idle-prompt.visual.spec.ts
run 1: PASS in 6 s (3 passed (4.7s))
run 2: PASS in 6 s (3 passed (4.6s))
run 3: PASS in 6 s (3 passed (4.4s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-kiosk --project=rd-kiosk-1080 --update-snapshots=none --reporter=line --workers=2 --retries=1 (74 s)
[19/32] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-locker-unlock.visual.spec.ts:10:7 › locker unlock ready @components/locker-unlock
[20/32] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-locker-unlock.visual.spec.ts:10:7 › locker unlock sending @components/locker-unlock
[21/32] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-locker-unlock.visual.spec.ts:10:7 › locker unlock open @components/locker-unlock
[22/32] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-locker-unlock.visual.spec.ts:10:7 › locker unlock ended @components/locker-unlock
[23/32] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-locker-unlock.visual.spec.ts:10:7 › locker unlock unreachable @components/locker-unlock
[24/32] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-overlay.visual.spec.ts:9:7 › overlay buy-1 @components/overlay
[25/32] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-overlay.visual.spec.ts:9:7 › overlay buy-3 @components/overlay
[26/32] [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:135:7 › kiosk — /sell deep flow (real throwaway item) › sell/slot, sell/place
[27/32] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-overlay.visual.spec.ts:9:7 › overlay buy-4 @components/overlay
[28/32] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-overlay.visual.spec.ts:9:7 › overlay sell-2 @components/overlay
[29/32] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-overlay.visual.spec.ts:20:5 › overlay closed until asked @components/overlay
[30/32] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-screen-header.visual.spec.ts:15:5 › screen header harness @components/screen-header
[31/32] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-screen-header.visual.spec.ts:20:5 › screen header back button states @components/screen-header
[32/32] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\elements-qr-code.visual.spec.ts:9:5 › qr block harness @elements/qr-code
  32 passed (1.2m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (7 s)

npx tsc --noEmit -p . (10 s)
```

## PASS: 9 build

```
npx next build (37 s)
├ ○ /buy/login                           11.3 kB         401 kB
├ ○ /buy/success                         4.76 kB         394 kB
├ ƒ /harness/[[...item]]                 10.5 kB         125 kB
├ ○ /return                              1.73 kB         395 kB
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
```
