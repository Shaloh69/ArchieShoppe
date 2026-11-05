# Gate: sprites/empty-state-art

2026-11-05T02:19:35.166Z, at 73a5e0f + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-dribbble-blu-empty-states.png, ref-02-dribbble-merixstudio-empty-illustrations.png
```

## PASS: 2 cited

```
client/shop/components/state-block/state-block.css
client/shop/components/state-block/state-block.tsx
client/shop/harness/registry.ts
client/shop/components/imagery/empty-art.tsx
client/shop/harness/sprites/empty-state-art.tsx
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
npx playwright test qa/tests/works/shop/sprites-empty-state-art.works.spec.ts --project=works-shop --reporter=line (13 s)
Running 4 tests using 1 worker
[1/4] [works-shop] › qa\tests\works\shop\sprites-empty-state-art.works.spec.ts:26:7 › empty-state art › a fresh buyer sees three empty states, each with its own art
[2/4] [works-shop] › qa\tests\works\shop\sprites-empty-state-art.works.spec.ts:39:7 › empty-state art › after a real save, saved shows its count and no art; the others stay empty
[3/4] [works-shop] › qa\tests\works\shop\sprites-empty-state-art.works.spec.ts:53:7 › empty-state art › offline shows the offline art, never an empty list; Try again recovers
[4/4] [works-shop] › qa\tests\works\shop\sprites-empty-state-art.works.spec.ts:71:7 › empty-state art › every art is its own drawing, in its register, at its size; StateBlock without art keeps its glyph
  4 passed (11.5s)
(node:28360) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/sprites-empty-state-art.visual.spec.ts
run 1: PASS in 7 s (3 passed (5.0s))
run 2: PASS in 7 s (3 passed (5.2s))
run 3: PASS in 7 s (3 passed (5.6s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (456 s)
(Use `node --trace-warnings ...` to show where the warning was created)
(node:6116) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:30532) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:28840) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:25628) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:27208) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:11672) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:32364) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (8 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (48 s)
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
(node:32684) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793845145796 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
