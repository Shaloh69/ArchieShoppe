# Gate: loading/inline-loading

2026-11-05T05:07:13.387Z, at 2e954fb + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-carbon-inline-loading-frames.png, ref-02-dribbble-button-states-frames.png
```

## PASS: 2 cited

```
client/shop/components/inline-loading/inline-loading.css
client/shop/components/inline-loading/inline-loading.tsx
client/shop/harness/loading/inline-loading.tsx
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
npx playwright test qa/tests/works/shop/loading-inline-loading.works.spec.ts --project=works-shop --reporter=line (17 s)
Running 4 tests using 1 worker
[1/4] [works-shop] › qa\tests\works\shop\loading-inline-loading.works.spec.ts:31:7 › inline loading › save: one request, busy, Saved with the check, the DB row, then the label; no double request
[2/4] [works-shop] › qa\tests\works\shop\loading-inline-loading.works.spec.ts:63:7 › inline loading › a 404 and offline show their reason under the button and write nothing
[3/4] [works-shop] › qa\tests\works\shop\loading-inline-loading.works.spec.ts:80:7 › inline loading › InlineStatus says Saving then Saved and keeps its height
[4/4] [works-shop] › qa\tests\works\shop\loading-inline-loading.works.spec.ts:105:7 › inline loading › reduced motion: the spinner does not rotate
  4 passed (14.5s)
(node:30152) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 6 stable (3 runs)

```
baselines: 18 files in design/baselines/redesign/shop/loading-inline-loading.visual.spec.ts
run 1: PASS in 8 s (6 passed (6.6s))
run 2: PASS in 9 s (6 passed (6.5s))
run 3: PASS in 8 s (6 passed (6.2s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (508 s)
(Use `node --trace-warnings ...` to show where the warning was created)
(node:27156) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:33704) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:30608) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:27516) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:33116) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:21564) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:32364) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (8 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (57 s)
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
(node:32616) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793855198139 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
