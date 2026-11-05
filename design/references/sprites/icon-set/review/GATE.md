# Gate: sprites/icon-set

2026-11-05T01:59:32.307Z, at 9917318 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-dribbble-ecommerce-duotone-outline.jpg, ref-02-dribbble-system-outline.jpg
```

## PASS: 2 cited

```
client/shop/components/icon/set.ts
client/shop/harness/registry.ts
client/shop/harness/sprites/icon-set.tsx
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
npx playwright test qa/tests/works/shop/sprites-icon-set.works.spec.ts --project=works-shop --reporter=line (10 s)
Running 5 tests using 1 worker
[1/5] [works-shop] › qa\tests\works\shop\sprites-icon-set.works.spec.ts:22:7 › icon set › every meaning once, drawn in every weight, no glyph shared
[2/5] [works-shop] › qa\tests\works\shop\sprites-icon-set.works.spec.ts:52:7 › icon set › search narrows by name or use; no match shows the filtered state; Clear restores
[3/5] [works-shop] › qa\tests\works\shop\sprites-icon-set.works.spec.ts:74:7 › icon set › copy puts the call on the clipboard and toasts
[4/5] [works-shop] › qa\tests\works\shop\sprites-icon-set.works.spec.ts:86:7 › icon set › a blocked clipboard says so
[5/5] [works-shop] › qa\tests\works\shop\sprites-icon-set.works.spec.ts:95:7 › icon set › the gated iconography map is unchanged
  5 passed (7.6s)
(node:25332) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 6 stable (3 runs)

```
baselines: 18 files in design/baselines/redesign/shop/sprites-icon-set.visual.spec.ts
run 1: PASS in 9 s (6 passed (7.2s))
run 2: PASS in 9 s (6 passed (7.2s))
run 3: PASS in 9 s (6 passed (7.2s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (428 s)
(Use `node --trace-warnings ...` to show where the warning was created)
(node:4340) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:29240) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:8412) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:23652) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:8104) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:3360) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:21432) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (11 s)

npx tsc --noEmit -p . (5 s)
```

## PASS: 9 build

```
npx next build (50 s)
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
(node:26432) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793843940632 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
