# Gate: loading/boot-loader

2026-11-05T02:38:50.604Z, at 2587c35 + uncommitted changes. Verdict: **FAIL**

## PASS: 1 references

```
2 refs: ref-01-dribbble-lollypop-ecommerce-loading-frames.png, ref-02-dribbble-rota-launch-frames.png
```

## PASS: 2 cited

```
client/shop/harness/registry.ts
client/shop/components/boot-loader/boot-loader.css
client/shop/components/boot-loader/boot-loader.tsx
client/shop/harness/loading/boot-loader.tsx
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
npx playwright test qa/tests/works/shop/loading-boot-loader.works.spec.ts --project=works-shop --reporter=line (48 s)
      74 |     await context.setOffline(true);
      75 |     lost = true;
      76 |     await held[0].abort('internetdisconnected');
        at D:\Projects-Shem\Thesis\2026\ArchieShoppe\qa\tests\works\shop\loading-boot-loader.works.spec.ts:73:63
    attachment #1: screenshot (image/png) ──────────────────────────────────────────────────────────
    design\screenshots\test-runs\loading-boot-loader.works--fa4f4-coming-back-online-recovers-works-shop\test-failed-1.png
    ────────────────────────────────────────────────────────────────────────────────────────────────
    Error Context: design\screenshots\test-runs\loading-boot-loader.works--fa4f4-coming-back-online-recovers-works-shop\error-context.md
[5/5] [works-shop] › qa\tests\works\shop\loading-boot-loader.works.spec.ts:84:7 › boot loader › the roll advances with motion on and holds under reduced motion; no fake wait
  1 failed
    [works-shop] › qa\tests\works\shop\loading-boot-loader.works.spec.ts:65:7 › boot loader › a lost connection shows offline and coming back online recovers 
  1 did not run
  3 passed (46.0s)
(node:17448) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 6 stable (3 runs)

```
baselines: 18 files in design/baselines/redesign/shop/loading-boot-loader.visual.spec.ts
run 1: PASS in 8 s (6 passed (6.7s))
run 2: PASS in 8 s (6 passed (6.4s))
run 3: PASS in 7 s (6 passed (5.9s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (441 s)
(Use `node --trace-warnings ...` to show where the warning was created)
(node:31564) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:29672) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:1824) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:3260) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:20928) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:920) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:10644) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (4 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (43 s)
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
(node:29552) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793846303710 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
