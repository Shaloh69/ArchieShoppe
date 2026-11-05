# Gate: motion/toast-motion

2026-11-05T16:39:28.944Z, at c9a921c + uncommitted changes. Verdict: **FAIL**

## PASS: 1 references

```
2 refs: ref-01-dribbble-toast-stacking-frames.png, ref-02-m2-consecutive-snackbars-frames.png
```

## PASS: 2 cited

```
client/shop/components/toast/toast.css
client/shop/components/toast/toast.tsx
client/shop/harness/motion/toast-motion.tsx
client/shop/harness/registry.ts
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
npx playwright test qa/tests/works/shop/motion-toast-motion.works.spec.ts --project=works-shop --reporter=line (12 s)
Running 3 tests using 1 worker
[1/3] [works-shop] › qa\tests\works\shop\motion-toast-motion.works.spec.ts:34:7 › toast motion › arrive, leave, reflow
[2/3] [works-shop] › qa\tests\works\shop\motion-toast-motion.works.spec.ts:72:7 › toast motion › auto-dismiss leaves the same way
[3/3] [works-shop] › qa\tests\works\shop\motion-toast-motion.works.spec.ts:83:7 › toast motion › reduced motion: gone at once, nothing slides
  3 passed (9.2s)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/motion-toast-motion.visual.spec.ts
run 1: PASS in 16 s (3 passed (14.1s))
run 2: PASS in 10 s (3 passed (6.1s))
run 3: PASS in 10 s (3 passed (7.1s))
```

## FAIL: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (1134 s)
[467/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[468/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  2 failed
    [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-avatar.visual.spec.ts:31:7 › avatar account states @elements/avatar 
    [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-avatar.visual.spec.ts:31:7 › avatar change states @elements/avatar 
  7 flaky
    [rd-shop-390] › qa\tests\visual\redesign\shop\pages-item-id.visual.spec.ts:26:5 › item signed in @pages/shop-item-id 
    [rd-shop-390] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography 
    [rd-shop-768] › qa\tests\visual\redesign\shop\components-receipt-summary.visual.spec.ts:19:5 › receipt summary harness @components/receipt-summary 
    [rd-shop-768] › qa\tests\visual\redesign\shop\components-state-block.visual.spec.ts:18:5 › state block harness @components/state-block 
    [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-button.visual.spec.ts:13:5 › button harness @elements/button 
    [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-button.visual.spec.ts:20:7 › button primary states @elements/button 
    [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-auth-login.visual.spec.ts:13:7 › login shelf populated @pages/shop-auth-login 
  4 skipped
  446 passed (18.8m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (13 s)

npx tsc --noEmit -p . (5 s)
```

## PASS: 9 build

```
npx next build (66 s)
├ ○ /history                               11 kB         434 kB
├ ƒ /item/[id]                           9.73 kB         418 kB
├ ○ /listings                            3.42 kB         453 kB
├ ○ /profile                              8.3 kB         420 kB
├ ○ /refunds/new                         7.08 kB         405 kB
├ ○ /sell                                8.64 kB         449 kB
├ ○ /wallet                              8.47 kB         492 kB
├ ○ /wallet/cashout                        139 B         103 kB
└ ○ /wallet/top-up                         139 B         103 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.33 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
