# Gate: sprites/attract-art

2026-11-06T05:30:12.125Z, at 71e2051 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-undraw-shopping-bags.png, ref-02-undraw-package-arrived.png
```

## PASS: 2 cited

```
client/kiosk/components/attract-art/attract-art.css
client/kiosk/components/attract-art/attract-art.tsx
client/kiosk/harness/registry.ts
client/kiosk/harness/sprites/attract-art.tsx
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
npx playwright test qa/tests/works/kiosk/sprites-attract-art.works.spec.ts --project=works-kiosk --reporter=line (5 s)
Running 1 test using 1 worker
[1/1] [works-kiosk] › qa\tests\works\kiosk\sprites-attract-art.works.spec.ts:8:5 › a labelled vector scene of the real locker bank
  1 passed (3.2s)
```

## PASS: 6 stable (3 runs)

```
baselines: 2 files in design/baselines/redesign/kiosk/sprites-attract-art.visual.spec.ts
run 1: PASS in 5 s (1 passed (3.0s))
run 2: PASS in 5 s (1 passed (3.1s))
run 3: PASS in 5 s (1 passed (3.0s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-kiosk --project=rd-kiosk-1080 --update-snapshots=none --reporter=line --workers=2 --retries=1 (50 s)
[21/34] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-locker-unlock.visual.spec.ts:10:7 › locker unlock open @components/locker-unlock
[22/34] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-locker-unlock.visual.spec.ts:10:7 › locker unlock ended @components/locker-unlock
[23/34] [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:135:7 › kiosk — /sell deep flow (real throwaway item) › sell/slot, sell/place
[24/34] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-locker-unlock.visual.spec.ts:10:7 › locker unlock unreachable @components/locker-unlock
[25/34] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-overlay.visual.spec.ts:9:7 › overlay buy-1 @components/overlay
[26/34] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-overlay.visual.spec.ts:9:7 › overlay buy-3 @components/overlay
[27/34] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-overlay.visual.spec.ts:9:7 › overlay buy-4 @components/overlay
[28/34] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-overlay.visual.spec.ts:9:7 › overlay sell-2 @components/overlay
[29/34] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-overlay.visual.spec.ts:20:5 › overlay closed until asked @components/overlay
[30/34] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-screen-header.visual.spec.ts:15:5 › screen header harness @components/screen-header
[31/34] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-screen-header.visual.spec.ts:20:5 › screen header back button states @components/screen-header
[32/34] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\elements-qr-code.visual.spec.ts:9:5 › qr block harness @elements/qr-code
[33/34] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\sprites-attract-art.visual.spec.ts:8:5 › attract art harness @sprites/attract-art
[34/34] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\sprites-instruction-art.visual.spec.ts:8:5 › instruction art harness @sprites/instruction-art
  34 passed (48.8s)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (4 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (26 s)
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
(node:28820) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/kiosk/hero.ts?id=1793942997161 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\kiosk\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
