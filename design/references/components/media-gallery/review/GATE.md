# Gate: components/media-gallery

2026-11-10T06:09:06.105Z, at 2acce48 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
3 refs: ref-01-shopify-dawn-mobile.png, ref-02-shopify-ride-thumbnails.png, ref-03-shopify-sense-video-slide.png
```

## PASS: 2 cited

```
client/shop/components/media-gallery/media-gallery.css
client/shop/components/media-gallery/media-gallery.tsx
client/shop/harness/components/media-gallery.tsx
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
npx playwright test qa/tests/works/shop/components-media-gallery.works.spec.ts --project=works-shop --reporter=line (16 s)
Running 4 tests using 1 worker
[1/4] [works-shop] › qa\tests\works\shop\components-media-gallery.works.spec.ts:38:5 › a real listing: its own photos in order, then its video, which plays the uploaded file
[2/4] [works-shop] › qa\tests\works\shop\components-media-gallery.works.spec.ts:78:5 › arrow keys, Home / End and a swipe move the slide; only the current slide is reachable
[3/4] [works-shop] › qa\tests\works\shop\components-media-gallery.works.spec.ts:112:5 › it moves on its own until the pointer is over it, and never in reduced motion
[4/4] [works-shop] › qa\tests\works\shop\components-media-gallery.works.spec.ts:136:5 › one photo or none shows no controls; a broken photo still lets the buyer move on
  4 passed (14.9s)
```

## PASS: 6 stable (3 runs)

```
baselines: 42 files in design/baselines/redesign/shop/components-media-gallery.visual.spec.ts
run 1: PASS in 15 s (12 passed (13.4s))
run 2: PASS in 15 s (12 passed (13.9s))
run 3: PASS in 18 s (12 passed (15.9s))
```

## PASS: 7 suite

```
shared batch run at 2acce485 (suite-shop-2acce485.json):
npx playwright test --project=visual-shop --update-snapshots=none --reporter=line --workers=3 --retries=1 (729 s)
Running 705 tests using 3 workers
  4 skipped
  701 passed (12.1m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (10 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (49 s)
├ ○ /refunds/new                         6.31 kB         180 kB
├ ○ /sell                                5.18 kB         186 kB
├ ○ /wallet                              1.81 kB         193 kB
├ ○ /wallet/cashout                        139 B         103 kB
└ ○ /wallet/top-up                         139 B         103 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.39 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:7108) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1794290913042 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
