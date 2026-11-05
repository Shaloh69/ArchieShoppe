# Gate: motion/modal-motion

2026-11-05T16:56:12.062Z, at c9a921c + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-m2-fade-pattern-dialog-frames.png, ref-02-m2-modal-bottom-sheet-frames.png
```

## PASS: 2 cited

```
client/shop/components/modal/modal.css
client/shop/components/modal/modal.tsx
client/shop/harness/motion/modal-motion.tsx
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
npx playwright test qa/tests/works/shop/motion-modal-motion.works.spec.ts --project=works-shop --reporter=line (16 s)
Running 4 tests using 1 worker
[1/4] [works-shop] › qa\tests\works\shop\motion-modal-motion.works.spec.ts:34:7 › modal motion › a dialog leaves the way it came, then closes and gives focus back
[2/4] [works-shop] › qa\tests\works\shop\motion-modal-motion.works.spec.ts:50:7 › modal motion › Escape leaves the same way; reopening during the exit keeps it open
[3/4] [works-shop] › qa\tests\works\shop\motion-modal-motion.works.spec.ts:73:7 › modal motion › on a phone the form sheet slides back down
[4/4] [works-shop] › qa\tests\works\shop\motion-modal-motion.works.spec.ts:86:7 › modal motion › reduced motion: closes at once, focus still returns
  4 passed (13.8s)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/motion-modal-motion.visual.spec.ts
run 1: PASS in 20 s (3 passed (16.7s))
run 2: PASS in 30 s (3 passed (25.9s))
run 3: PASS in 10 s (3 passed (7.8s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (862 s)
[454/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:10:5 › icon set harness @sprites/icon-set
[455/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:17:5 › icon set copy cell states @sprites/icon-set
[456/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-mascot.visual.spec.ts:9:5 › mascot harness @sprites/mascot
[457/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-onboarding-art.visual.spec.ts:9:5 › onboarding art harness @sprites/onboarding-art
[458/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[459/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[460/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[461/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[462/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  3 flaky
    [rd-shop-1440] › qa\tests\visual\redesign\shop\components-toast.visual.spec.ts:36:5 › toast action button states @components/toast 
    [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-avatar.visual.spec.ts:25:5 › avatar harness @elements/avatar 
    [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-avatar.visual.spec.ts:31:7 › avatar account states @elements/avatar 
  4 skipped
  452 passed (14.3m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (10 s)

npx tsc --noEmit -p . (5 s)
```

## PASS: 9 build

```
npx next build (45 s)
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
