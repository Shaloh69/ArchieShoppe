# Gate: motion/page-transitions

2026-11-05T05:17:58.993Z, at cb5fbc2 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-m2-fade-through-frames.png, ref-02-m2-shared-z-axis-frames.png
```

## PASS: 2 cited

```
client/shop/components/page-transition/page-transition.css
client/shop/components/page-transition/page-transition.tsx
client/shop/harness/motion/page-transitions.tsx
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
npx playwright test qa/tests/works/shop/motion-page-transitions.works.spec.ts --project=works-shop --reporter=line (11 s)
Running 5 tests using 1 worker
[1/5] [works-shop] › qa\tests\works\shop\motion-page-transitions.works.spec.ts:33:7 › page transitions › first draw: none
[2/5] [works-shop] › qa\tests\works\shop\motion-page-transitions.works.spec.ts:38:7 › page transitions › top level → top level fades through; into a child forward; back to the parent back
[3/5] [works-shop] › qa\tests\works\shop\motion-page-transitions.works.spec.ts:56:7 › page transitions › a search-only change does not move or re-mount the page
[4/5] [works-shop] › qa\tests\works\shop\motion-page-transitions.works.spec.ts:66:7 › page transitions › every route change puts focus on the heading and the window at the top
[5/5] [works-shop] › qa\tests\works\shop\motion-page-transitions.works.spec.ts:75:7 › page transitions › reduced motion: no transition anywhere; focus and scroll still move
  5 passed (9.5s)
(node:29792) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/motion-page-transitions.visual.spec.ts
run 1: PASS in 7 s (3 passed (4.6s))
run 2: PASS in 6 s (3 passed (4.7s))
run 3: PASS in 8 s (3 passed (6.4s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (523 s)
(Use `node --trace-warnings ...` to show where the warning was created)
(node:28272) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:24864) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:28080) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:13164) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:26116) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:18972) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:13080) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (17 s)

npx tsc --noEmit -p . (5 s)
```

## PASS: 9 build

```
npx next build (65 s)
├ ○ /listings                            3.44 kB         453 kB
├ ○ /profile                             5.27 kB         420 kB
├ ○ /refunds/new                         8.13 kB         406 kB
├ ○ /sell                                8.64 kB         450 kB
└ ○ /wallet                              8.46 kB         493 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.18 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:24508) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793855839344 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
