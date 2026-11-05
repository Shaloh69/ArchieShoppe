# Gate: components/locker-unlock

2026-11-05T21:59:23.090Z, at da11bc9 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-antd-progress-circle.png, ref-02-antd-statistic-timer.png
```

## PASS: 2 cited

```
client/kiosk/components/locker-unlock/locker-unlock.css
client/kiosk/components/locker-unlock/locker-unlock.tsx
client/kiosk/harness/components/locker-unlock.tsx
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
npx playwright test qa/tests/works/kiosk/components-locker-unlock.works.spec.ts --project=works-kiosk --reporter=line (6 s)
Running 2 tests using 2 workers
[1/2] [works-kiosk] › qa\tests\works\kiosk\components-locker-unlock.works.spec.ts:10:5 › a real pickup code through the API: no board here, so the locker did not answer
[2/2] [works-kiosk] › qa\tests\works\kiosk\components-locker-unlock.works.spec.ts:27:5 › when the board answers, the window counts 5 to 0 and Open again opens again
  2 passed (4.3s)
```

## PASS: 6 stable (3 runs)

```
baselines: 10 files in design/baselines/redesign/kiosk/components-locker-unlock.visual.spec.ts
run 1: PASS in 7 s (5 passed (5.4s))
run 2: PASS in 8 s (5 passed (6.4s))
run 3: PASS in 7 s (5 passed (5.4s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-kiosk --project=rd-kiosk-1080 --update-snapshots=none --reporter=line --workers=2 --retries=1 (52 s)
[16/29] [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:65:7 › kiosk — /buy deep flow (real throwaway item + buyer) › buy/browse, buy/item, buy/confirm, buy/success
[17/29] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-locker-unlock.visual.spec.ts:10:7 › locker unlock sending @components/locker-unlock
[18/29] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-locker-unlock.visual.spec.ts:10:7 › locker unlock open @components/locker-unlock
[19/29] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-locker-unlock.visual.spec.ts:10:7 › locker unlock ended @components/locker-unlock
[20/29] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-locker-unlock.visual.spec.ts:10:7 › locker unlock unreachable @components/locker-unlock
[21/29] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-overlay.visual.spec.ts:9:7 › overlay buy-1 @components/overlay
[22/29] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-overlay.visual.spec.ts:9:7 › overlay buy-3 @components/overlay
[23/29] [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:135:7 › kiosk — /sell deep flow (real throwaway item) › sell/slot, sell/place
[24/29] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-overlay.visual.spec.ts:9:7 › overlay buy-4 @components/overlay
[25/29] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-overlay.visual.spec.ts:9:7 › overlay sell-2 @components/overlay
[26/29] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-overlay.visual.spec.ts:20:5 › overlay closed until asked @components/overlay
[27/29] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-screen-header.visual.spec.ts:15:5 › screen header harness @components/screen-header
[28/29] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-screen-header.visual.spec.ts:20:5 › screen header back button states @components/screen-header
[29/29] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\elements-qr-code.visual.spec.ts:9:5 › qr block harness @elements/qr-code
  29 passed (50.6s)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (7 s)

npx tsc --noEmit -p . (9 s)
```

## PASS: 9 build

```
npx next build (46 s)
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
(node:5004) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/kiosk/hero.ts?id=1793915933244 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\kiosk\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
