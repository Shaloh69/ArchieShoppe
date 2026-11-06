# Gate: motion/attract-loop

2026-11-06T09:36:47.999Z, at . Verdict: **FAIL**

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

## FAIL: 5 works

```
npx playwright test qa/tests/works/kiosk/motion-attract-loop.works.spec.ts --project=works-kiosk --reporter=line (33 s)
      25 |   await expect(loop).toHaveAttribute('data-attract-slide', 'pickup', { timeout: 3_000 });
      26 |
    > 27 |   await page.locator('.aloop-title').dblclick();
         |                                        ^
      28 |   await expect(loop).toHaveAttribute('data-attract', 'waking');
      29 |   expect(await animationsOf(page.locator('.aloop-slide'))).toEqual(['attract-wake:300']);
      30 |   await expect(page.locator('[data-live-wakes]')).toHaveAttribute('data-live-wakes', '1');
        at D:\Projects-Shem\Thesis\2026\ArchieShoppe\qa\tests\works\kiosk\motion-attract-loop.works.spec.ts:27:40
    attachment #1: screenshot (image/png) ──────────────────────────────────────────────────────────
    design\screenshots\test-runs\motion-attract-loop.works--69171-ance-and-a-touch-wakes-once-works-kiosk\test-failed-1.png
    ────────────────────────────────────────────────────────────────────────────────────────────────
    Error Context: design\screenshots\test-runs\motion-attract-loop.works--69171-ance-and-a-touch-wakes-once-works-kiosk\error-context.md
  1 failed
    [works-kiosk] › qa\tests\works\kiosk\motion-attract-loop.works.spec.ts:12:5 › slides cycle with their entrance, and a touch wakes once 
  3 passed (31.0s)
```

## FAIL: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/kiosk/motion-attract-loop.visual.spec.ts
run 1: PASS in 6 s (3 passed (4.0s))
run 2: PASS in 5 s (3 passed (3.5s))
run 3: FAIL in 2 s (3 failed)
    Error: worker process exited unexpectedly (code=3221225794, signal=null)
    Error: worker process exited unexpectedly (code=3221225794, signal=null)
    Error: worker process exited unexpectedly (code=3221225794, signal=null)
  3 failed
```

## FAIL: 7 suite

```
npx playwright test --project=visual-kiosk --project=rd-kiosk-1080 --update-snapshots=none --reporter=line --workers=2 --retries=1 (0 s)
```

## FAIL: 8 typecheck

```
npx tsc --noEmit -p . (0 s)

npx tsc --noEmit -p . (0 s)
```

## FAIL: 9 build

```
npx next build (0 s)
```
