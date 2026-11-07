# Gate: components/photo-compare

2026-11-07T20:51:01.080Z, at e45ee63 + uncommitted changes. Verdict: **FAIL**

## PASS: 1 references

```
2 refs: ref-01-img-comparison-slider.png, ref-02-github-image-diff-2up.png
```

## PASS: 2 cited

```
client/admin/harness/registry.ts
client/admin/components/photo-compare/photo-compare.css
client/admin/components/photo-compare/photo-compare.tsx
client/admin/harness/components/photo-compare.tsx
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
npx playwright test qa/tests/works/admin/components-photo-compare.works.spec.ts --project=works-admin --reporter=line (6 s)
Running 4 tests using 4 workers
[1/4] [works-admin] › qa\tests\works\admin\components-photo-compare.works.spec.ts:33:5 › the slider follows the keyboard and a drag
[2/4] [works-admin] › qa\tests\works\admin\components-photo-compare.works.spec.ts:60:5 › a second return photo swaps the compared photo and its verdict
[3/4] [works-admin] › qa\tests\works\admin\components-photo-compare.works.spec.ts:71:5 › missing and broken photos: the slider is refused, the frames say why
[4/4] [works-admin] › qa\tests\works\admin\components-photo-compare.works.spec.ts:22:5 › switches between side by side and the slider
  4 passed (4.2s)
```

## PASS: 6 stable (3 runs)

```
baselines: 30 files in design/baselines/redesign/admin/components-photo-compare.visual.spec.ts
run 1: PASS in 10 s (6 passed (8.5s))
run 2: PASS in 10 s (6 passed (8.4s))
run 3: PASS in 10 s (6 passed (8.4s))
```

## FAIL: 7 suite

```
npx playwright test --project=visual-admin --project=rd-admin-390 --project=rd-admin-768 --project=rd-admin-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (85 s)
[18/26] [visual-admin] › qa\tests\visual\admin-visual.spec.ts:97:9 › admin — authenticated routes › /money
[19/26] [visual-admin] › qa\tests\visual\admin-visual.spec.ts:97:9 › admin — authenticated routes › /money — books off
[20/26] [visual-admin] › qa\tests\visual\admin-visual.spec.ts:107:7 › admin — authenticated routes › /reports
[21/26] [visual-admin] › qa\tests\visual\admin-visual.spec.ts:114:7 › admin — authenticated routes › /analytics/orders
[22/26] [visual-admin] › qa\tests\visual\admin-visual.spec.ts:120:7 › admin — authenticated routes › /overview — loading state
[23/26] [rd-admin-390] › qa\tests\visual\redesign\admin\components-photo-compare.visual.spec.ts:19:5 › photo compare harness @components/photo-compare
[24/26] [rd-admin-390] › qa\tests\visual\redesign\admin\components-photo-compare.visual.spec.ts:24:5 › photo compare slider handle and thumbnail states @components/photo-compare
[25/26] [rd-admin-768] › qa\tests\visual\redesign\admin\components-photo-compare.visual.spec.ts:19:5 › photo compare harness @components/photo-compare
[26/26] [rd-admin-768] › qa\tests\visual\redesign\admin\components-photo-compare.visual.spec.ts:24:5 › photo compare slider handle and thumbnail states @components/photo-compare
[27/26] [rd-admin-1440] › qa\tests\visual\redesign\admin\components-photo-compare.visual.spec.ts:19:5 › photo compare harness @components/photo-compare
[28/26] [rd-admin-1440] › qa\tests\visual\redesign\admin\components-photo-compare.visual.spec.ts:24:5 › photo compare slider handle and thumbnail states @components/photo-compare
  2 failed
    [visual-admin] › qa\tests\visual\admin-visual.spec.ts:71:9 › admin — authenticated routes › /users 
    [visual-admin] › qa\tests\visual\admin-visual.spec.ts:71:9 › admin — authenticated routes › /analytics/verification 
  24 passed (1.4m)
```

## FAIL: 8 typecheck

```
npx tsc --noEmit -p . (9 s)

npx tsc --noEmit -p . (4 s)
qa/tests/visual/redesign/admin/components-photo-compare.visual.spec.ts(16,40): error TS2488: Type 'HTMLCollectionOf<HTMLImageElement>' must have a '[Symbol.iterator]()' method that returns an iterator.
```

## PASS: 9 build

```
npx next build (57 s)
├ ○ /reports                             7.21 kB         530 kB
├ ○ /settings                            6.33 kB         400 kB
├ ○ /top-ups                                4 kB         462 kB
├ ○ /transactions                        10.5 kB         465 kB
└ ○ /users                               5.91 kB         457 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)           2.2 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:9952) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/admin/hero.ts?id=1794084625350 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\admin\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
