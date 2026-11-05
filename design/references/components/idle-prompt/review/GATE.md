# Gate: components/idle-prompt

2026-11-05T22:05:46.479Z, at 55878d1 + uncommitted changes. Verdict: **FAIL**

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

## FAIL: 5 works

```
npx playwright test qa/tests/works/kiosk/components-idle-prompt.works.spec.ts --project=works-kiosk --reporter=line (12 s)
      20 |   await expect(prompt).toHaveCount(0);
      21 |   await page.clock.runFor(1_500);
    > 22 |   await expect(prompt).toHaveAttribute('data-idle-prompt', '15');
         |                        ^
      23 |   await page.clock.runFor(10_000);
      24 |   await expect(prompt).toHaveAttribute('data-idle-prompt', '5');
      25 |   await page.locator('[data-idle-stay]').click();
        at D:\Projects-Shem\Thesis\2026\ArchieShoppe\qa\tests\works\kiosk\components-idle-prompt.works.spec.ts:22:24
    attachment #1: screenshot (image/png) ──────────────────────────────────────────────────────────
    design\screenshots\test-runs\components-idle-prompt.wor-8d9f9-counts-15-and-Stay-restarts-works-kiosk\test-failed-1.png
    ────────────────────────────────────────────────────────────────────────────────────────────────
    Error Context: design\screenshots\test-runs\components-idle-prompt.wor-8d9f9-counts-15-and-Stay-restarts-works-kiosk\error-context.md
  1 failed
    [works-kiosk] › qa\tests\works\kiosk\components-idle-prompt.works.spec.ts:17:5 › the warning comes at 30 s, counts 15, and Stay restarts 
  1 passed (10.3s)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/kiosk/components-idle-prompt.visual.spec.ts
run 1: PASS in 7 s (3 passed (4.5s))
run 2: PASS in 7 s (3 passed (4.7s))
run 3: PASS in 7 s (3 passed (4.5s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-kiosk --project=rd-kiosk-1080 --update-snapshots=none --reporter=line --workers=2 --retries=1 (60 s)
[19/32] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-locker-unlock.visual.spec.ts:10:7 › locker unlock ready @components/locker-unlock
[20/32] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-locker-unlock.visual.spec.ts:10:7 › locker unlock sending @components/locker-unlock
[21/32] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-locker-unlock.visual.spec.ts:10:7 › locker unlock open @components/locker-unlock
[22/32] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-locker-unlock.visual.spec.ts:10:7 › locker unlock ended @components/locker-unlock
[23/32] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-locker-unlock.visual.spec.ts:10:7 › locker unlock unreachable @components/locker-unlock
[24/32] [visual-kiosk] › qa\tests\visual\kiosk-visual.spec.ts:135:7 › kiosk — /sell deep flow (real throwaway item) › sell/slot, sell/place
[25/32] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-overlay.visual.spec.ts:9:7 › overlay buy-1 @components/overlay
[26/32] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-overlay.visual.spec.ts:9:7 › overlay buy-3 @components/overlay
[27/32] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-overlay.visual.spec.ts:9:7 › overlay buy-4 @components/overlay
[28/32] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-overlay.visual.spec.ts:9:7 › overlay sell-2 @components/overlay
[29/32] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-overlay.visual.spec.ts:20:5 › overlay closed until asked @components/overlay
[30/32] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-screen-header.visual.spec.ts:15:5 › screen header harness @components/screen-header
[31/32] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\components-screen-header.visual.spec.ts:20:5 › screen header back button states @components/screen-header
[32/32] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\elements-qr-code.visual.spec.ts:9:5 › qr block harness @elements/qr-code
  32 passed (57.7s)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (5 s)

npx tsc --noEmit -p . (5 s)
```

## PASS: 9 build

```
npx next build (33 s)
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
(node:23488) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/kiosk/hero.ts?id=1793916324788 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\kiosk\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
