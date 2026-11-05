# Gate: loading/page-loading

2026-11-05T02:47:13.798Z, at 2587c35 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-m2-linear-loading-a-screen-frames.png, ref-02-m2-whole-screen-loading-frames.png
```

## PASS: 2 cited

```
client/shop/components/page-loading/page-loading.css
client/shop/components/page-loading/page-loading.tsx
client/shop/harness/loading/page-loading.tsx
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
npx playwright test qa/tests/works/shop/loading-page-loading.works.spec.ts --project=works-shop --reporter=line (15 s)
Running 5 tests using 1 worker
[1/5] [works-shop] › qa\tests\works\shop\loading-page-loading.works.spec.ts:47:7 › route loading › a held route shows the bar after 150 ms; releasing it completes the bar and draws the new page
[2/5] [works-shop] › qa\tests\works\shop\loading-page-loading.works.spec.ts:70:7 › route loading › a fast route never draws the bar
[3/5] [works-shop] › qa\tests\works\shop\loading-page-loading.works.spec.ts:91:7 › route loading › the content wait says what is loading, then shows the real total from the API
[4/5] [works-shop] › qa\tests\works\shop\loading-page-loading.works.spec.ts:113:7 › route loading › back completes the bar the same way; a modified click and a #hash link never start it
[5/5] [works-shop] › qa\tests\works\shop\loading-page-loading.works.spec.ts:147:7 › route loading › reduced motion draws the bar still while waiting
  5 passed (13.2s)
(node:23652) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/loading-page-loading.visual.spec.ts
run 1: PASS in 6 s (3 passed (4.1s))
run 2: PASS in 6 s (3 passed (4.2s))
run 3: PASS in 6 s (3 passed (4.2s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (423 s)
(Use `node --trace-warnings ...` to show where the warning was created)
(node:16348) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:21420) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:29368) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:972) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:31900) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:23872) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:28684) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (8 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (35 s)
├ ○ /design-system                       4.11 kB         279 kB
├ ƒ /harness/[[...item]]                  160 kB         266 kB
├ ○ /history                               11 kB         435 kB
├ ƒ /item/[id]                           6.61 kB         418 kB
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
```
