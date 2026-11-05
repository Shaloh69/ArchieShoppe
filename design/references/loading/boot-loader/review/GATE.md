# Gate: loading/boot-loader

2026-11-05T04:46:40.965Z, at d72d855 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-dribbble-lollypop-ecommerce-loading-frames.png, ref-02-dribbble-rota-launch-frames.png
```

## PASS: 2 cited

```
client/shop/components/boot-loader/boot-loader.css
client/shop/components/boot-loader/boot-loader.tsx
client/shop/harness/loading/boot-loader.tsx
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
npx playwright test qa/tests/works/shop/loading-boot-loader.works.spec.ts --project=works-shop --reporter=line (28 s)
Running 5 tests using 1 worker
[1/5] [works-shop] › qa\tests\works\shop\loading-boot-loader.works.spec.ts:25:7 › boot loader › a normal first load reaches the page with the real session, signed in and out
[2/5] [works-shop] › qa\tests\works\shop\loading-boot-loader.works.spec.ts:38:7 › boot loader › a held health check shows slow after 8 s, then the page
[3/5] [works-shop] › qa\tests\works\shop\loading-boot-loader.works.spec.ts:54:7 › boot loader › 503 shows unreachable; Try again after the API is back reaches the page
[4/5] [works-shop] › qa\tests\works\shop\loading-boot-loader.works.spec.ts:65:7 › boot loader › a lost connection shows offline and coming back online recovers
[5/5] [works-shop] › qa\tests\works\shop\loading-boot-loader.works.spec.ts:86:7 › boot loader › the roll advances with motion on and holds under reduced motion; no fake wait
  5 passed (26.1s)
(node:14988) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 6 stable (3 runs)

```
baselines: 18 files in design/baselines/redesign/shop/loading-boot-loader.visual.spec.ts
run 1: PASS in 7 s (6 passed (5.5s))
run 2: PASS in 7 s (6 passed (5.5s))
run 3: PASS in 7 s (6 passed (5.2s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (464 s)
(Use `node --trace-warnings ...` to show where the warning was created)
(node:2960) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:17136) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:26180) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:32984) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:16572) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:29564) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:28728) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (7 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (46 s)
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
(node:20092) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793853972395 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
