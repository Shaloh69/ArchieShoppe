# Gate: motion/toast-motion

2026-11-05T18:22:22.405Z, at a5cf18f + uncommitted changes. Verdict: **PASS**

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
npx playwright test qa/tests/works/shop/motion-toast-motion.works.spec.ts --project=works-shop --reporter=line (8 s)
Running 3 tests using 1 worker
[1/3] [works-shop] › qa\tests\works\shop\motion-toast-motion.works.spec.ts:34:7 › toast motion › arrive, leave, reflow
[2/3] [works-shop] › qa\tests\works\shop\motion-toast-motion.works.spec.ts:72:7 › toast motion › auto-dismiss leaves the same way
[3/3] [works-shop] › qa\tests\works\shop\motion-toast-motion.works.spec.ts:83:7 › toast motion › reduced motion: gone at once, nothing slides
  3 passed (6.7s)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/motion-toast-motion.visual.spec.ts
run 1: PASS in 5 s (3 passed (3.7s))
run 2: PASS in 5 s (3 passed (3.8s))
run 3: PASS in 5 s (3 passed (3.8s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (553 s)
[447/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-item-id.visual.spec.ts:34:5 › item not found @pages/shop-item-id
[448/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-item-id.visual.spec.ts:41:5 › item no reviews @pages/shop-item-id
[449/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-item-id.visual.spec.ts:50:5 › item more in category @pages/shop-item-id
[450/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-empty-state-art.visual.spec.ts:9:5 › empty-state art harness @sprites/empty-state-art
[451/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:10:5 › icon set harness @sprites/icon-set
[452/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:17:5 › icon set copy cell states @sprites/icon-set
[453/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-mascot.visual.spec.ts:9:5 › mascot harness @sprites/mascot
[454/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-onboarding-art.visual.spec.ts:9:5 › onboarding art harness @sprites/onboarding-art
[455/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[456/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[457/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[458/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[459/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  4 skipped
  455 passed (9.2m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (6 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (41 s)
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
  └ other shared chunks (total)          2.34 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
