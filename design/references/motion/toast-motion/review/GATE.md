# Gate: motion/toast-motion

2026-11-05T13:47:59.675Z, at 0234651 + uncommitted changes. Verdict: **PASS**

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
npx playwright test qa/tests/works/shop/motion-toast-motion.works.spec.ts --project=works-shop --reporter=line (9 s)
Running 3 tests using 1 worker
[1/3] [works-shop] › qa\tests\works\shop\motion-toast-motion.works.spec.ts:34:7 › toast motion › arrive, leave, reflow
[2/3] [works-shop] › qa\tests\works\shop\motion-toast-motion.works.spec.ts:72:7 › toast motion › auto-dismiss leaves the same way
[3/3] [works-shop] › qa\tests\works\shop\motion-toast-motion.works.spec.ts:83:7 › toast motion › reduced motion: gone at once, nothing slides
  3 passed (7.4s)
(node:18592) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/motion-toast-motion.visual.spec.ts
run 1: PASS in 6 s (3 passed (4.3s))
run 2: PASS in 6 s (3 passed (4.6s))
run 3: PASS in 6 s (3 passed (4.3s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (689 s)
(Use `node --trace-warnings ...` to show where the warning was created)
(node:25812) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:28052) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:28488) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:13376) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:22536) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:12872) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:29436) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (14 s)

npx tsc --noEmit -p . (6 s)
```

## PASS: 9 build

```
npx next build (63 s)
├ ○ /design-system                       4.11 kB         279 kB
├ ƒ /harness/[[...item]]                  174 kB         280 kB
├ ○ /history                               11 kB         435 kB
├ ƒ /item/[id]                           6.61 kB         418 kB
├ ○ /listings                            3.44 kB         453 kB
├ ○ /profile                             5.27 kB         420 kB
├ ○ /refunds/new                         8.13 kB         406 kB
├ ○ /sell                                8.64 kB         450 kB
└ ○ /wallet                              8.47 kB         493 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.17 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
