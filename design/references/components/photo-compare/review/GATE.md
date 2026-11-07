# Gate: components/photo-compare

2026-11-07T20:57:44.106Z, at e56cf6b + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-img-comparison-slider.png, ref-02-github-image-diff-2up.png
```

## PASS: 2 cited

```
client/admin/components/photo-compare/photo-compare.css
client/admin/components/photo-compare/photo-compare.tsx
client/admin/harness/components/photo-compare.tsx
client/admin/harness/registry.ts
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
npx playwright test qa/tests/works/admin/components-photo-compare.works.spec.ts --project=works-admin --reporter=line (5 s)
Running 4 tests using 4 workers
[1/4] [works-admin] › qa\tests\works\admin\components-photo-compare.works.spec.ts:22:5 › switches between side by side and the slider
[2/4] [works-admin] › qa\tests\works\admin\components-photo-compare.works.spec.ts:33:5 › the slider follows the keyboard and a drag
[3/4] [works-admin] › qa\tests\works\admin\components-photo-compare.works.spec.ts:71:5 › missing and broken photos: the slider is refused, the frames say why
[4/4] [works-admin] › qa\tests\works\admin\components-photo-compare.works.spec.ts:60:5 › a second return photo swaps the compared photo and its verdict
  4 passed (3.9s)
```

## PASS: 6 stable (3 runs)

```
baselines: 30 files in design/baselines/redesign/admin/components-photo-compare.visual.spec.ts
run 1: PASS in 10 s (6 passed (7.9s))
run 2: PASS in 10 s (6 passed (8.4s))
run 3: PASS in 11 s (6 passed (8.6s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-admin --project=rd-admin-390 --project=rd-admin-768 --project=rd-admin-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (51 s)
[13/26] [visual-admin] › qa\tests\visual\admin-visual.spec.ts:76:9 › admin — authenticated routes › /analytics/verification
[14/26] [visual-admin] › qa\tests\visual\admin-visual.spec.ts:76:9 › admin — authenticated routes › /analytics/inventory
[15/26] [visual-admin] › qa\tests\visual\admin-visual.spec.ts:76:9 › admin — authenticated routes › /kiosk-ads
[16/26] [visual-admin] › qa\tests\visual\admin-visual.spec.ts:102:9 › admin — authenticated routes › /money
[17/26] [visual-admin] › qa\tests\visual\admin-visual.spec.ts:102:9 › admin — authenticated routes › /money — books off
[18/26] [visual-admin] › qa\tests\visual\admin-visual.spec.ts:112:7 › admin — authenticated routes › /reports
[19/26] [visual-admin] › qa\tests\visual\admin-visual.spec.ts:119:7 › admin — authenticated routes › /analytics/orders
[20/26] [visual-admin] › qa\tests\visual\admin-visual.spec.ts:125:7 › admin — authenticated routes › /overview — loading state
[21/26] [rd-admin-390] › qa\tests\visual\redesign\admin\components-photo-compare.visual.spec.ts:19:5 › photo compare harness @components/photo-compare
[22/26] [rd-admin-390] › qa\tests\visual\redesign\admin\components-photo-compare.visual.spec.ts:24:5 › photo compare slider handle and thumbnail states @components/photo-compare
[23/26] [rd-admin-768] › qa\tests\visual\redesign\admin\components-photo-compare.visual.spec.ts:19:5 › photo compare harness @components/photo-compare
[24/26] [rd-admin-768] › qa\tests\visual\redesign\admin\components-photo-compare.visual.spec.ts:24:5 › photo compare slider handle and thumbnail states @components/photo-compare
[25/26] [rd-admin-1440] › qa\tests\visual\redesign\admin\components-photo-compare.visual.spec.ts:19:5 › photo compare harness @components/photo-compare
[26/26] [rd-admin-1440] › qa\tests\visual\redesign\admin\components-photo-compare.visual.spec.ts:24:5 › photo compare slider handle and thumbnail states @components/photo-compare
  26 passed (49.5s)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (9 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (37 s)
├ ○ /money                               7.09 kB         438 kB
├ ○ /monitor                             10.3 kB         419 kB
├ ○ /overview                            4.37 kB         435 kB
├ ○ /refunds                             3.28 kB         435 kB
├ ○ /reports                             7.21 kB         530 kB
├ ○ /settings                            6.33 kB         400 kB
├ ○ /top-ups                                4 kB         462 kB
├ ○ /transactions                        10.5 kB         465 kB
└ ○ /users                               5.91 kB         457 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.19 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
