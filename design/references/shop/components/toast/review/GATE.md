# Gate: shop/components/toast

2026-11-01T15:01:47.779Z, at 350c069 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
4 refs: ref-01-fluent-toast-intents.png, ref-02-fluent-toast-title-action.png, ref-03-m3-snackbar-undo.png, ref-04-m3-snackbar-retry.png
```

## PASS: 2 cited

```
client/shop/components/toast/toast.css
client/shop/components/toast/toast.tsx
client/shop/harness/components/toast.tsx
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
npx playwright test qa/tests/works/shop/components-toast.works.spec.ts --project=works-shop --reporter=line (61 s)
Running 5 tests using 1 worker
[1/5] [works-shop] › qa\tests\works\shop\components-toast.works.spec.ts:38:7 › toast › Save → "Saved" → Undo really unsaves, and focus comes back to Save
[2/5] [works-shop] › qa\tests\works\shop\components-toast.works.spec.ts:68:7 › toast › the close writes nothing
[3/5] [works-shop] › qa\tests\works\shop\components-toast.works.spec.ts:82:7 › toast › a failed Undo says why, keeps the row, and Retry removes it
[4/5] [works-shop] › qa\tests\works\shop\components-toast.works.spec.ts:110:7 › toast › a refused save is an error toast and writes nothing
[5/5] [works-shop] › qa\tests\works\shop\components-toast.works.spec.ts:130:7 › toast › time: gone on its own, held by the pointer and by focus; Escape closes; Tab reaches it
  5 passed (59.1s)
```

## PASS: 6 stable (3 runs)

```
baselines: 36 files in design/baselines/redesign/shop/components-toast.visual.spec.ts
run 1: PASS in 15 s (12 passed (12.6s))
run 2: PASS in 14 s (12 passed (12.2s))
run 3: PASS in 16 s (12 passed (14.9s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 (277 s)
[204/216] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input search states @shop/elements/text-input
[205/216] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input area states @shop/elements/text-input
[206/216] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:33:5 › text-input password toggle states and shown @shop/elements/text-input
[207/216] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:46:5 › text-input search clear states @shop/elements/text-input
[208/216] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:25:5 › tooltip harness @shop/elements/tooltip
[209/216] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:70:5 › tooltip icon button states @shop/elements/tooltip
[210/216] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip info trigger states @shop/elements/tooltip
[211/216] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip text trigger states @shop/elements/tooltip
[212/216] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @shop/theming/iconography
[213/216] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @shop/theming/imagery
[214/216] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[215/216] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[216/216] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
  4 skipped
  212 passed (4.6m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (4 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (52 s)
├ ○ /listings                            3.44 kB         453 kB
├ ○ /profile                             5.27 kB         420 kB
├ ○ /refunds/new                         8.13 kB         406 kB
├ ○ /sell                                8.64 kB         450 kB
└ ○ /wallet                              8.35 kB         492 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.17 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:21424) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793545271483 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
