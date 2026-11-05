# Gate: loading/skeletons

2026-11-05T04:56:51.861Z, at d72d855 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
3 refs: ref-01-dribbble-finance-skeleton-frames.png, ref-02-carbon-progressive-loading.png, ref-03-carbon-text-skeleton.png
```

## PASS: 2 cited

```
client/shop/components/skeleton/skeleton.css
client/shop/components/skeleton/skeleton.tsx
client/shop/harness/loading/skeletons.tsx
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
npx playwright test qa/tests/works/shop/loading-skeletons.works.spec.ts --project=works-shop --reporter=line (8 s)
Running 3 tests using 1 worker
[1/3] [works-shop] › qa\tests\works\shop\loading-skeletons.works.spec.ts:32:7 › skeletons › held: 8 skeleton cards in a busy status group; answered: the real items in the same boxes
[2/3] [works-shop] › qa\tests\works\shop\loading-skeletons.works.spec.ts:60:7 › skeletons › an empty answer shows the filtered state; an error shows the error state; no skeleton left
[3/3] [works-shop] › qa\tests\works\shop\loading-skeletons.works.spec.ts:74:7 › skeletons › one shimmer for the group, in step across its bones; none under reduced motion
  3 passed (5.6s)
(node:29368) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/loading-skeletons.visual.spec.ts
run 1: PASS in 7 s (3 passed (5.3s))
run 2: PASS in 7 s (3 passed (4.8s))
run 3: PASS in 6 s (3 passed (4.7s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (519 s)
(Use `node --trace-warnings ...` to show where the warning was created)
(node:22724) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:17488) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:26124) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:19212) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:2824) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:29484) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:8536) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (8 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (49 s)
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
(node:28624) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793854582467 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
