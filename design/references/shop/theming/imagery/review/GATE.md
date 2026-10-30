# Gate: shop/theming/imagery

2026-10-30T16:46:05.340Z, at 0472132 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
4 refs: ref-01-m2-aspect-ratios.png, ref-02-wolt-blurhash-placeholder.png, ref-03-atlassian-spot-illustrations.png, ref-04-m2-empty-state-illustration.png
```

## PASS: 2 cited

```
client/shop/components/imagery/capture-print.tsx
client/shop/components/imagery/item-photo.tsx
client/shop/components/imagery/spot.tsx
client/shop/harness/registry.ts
client/shop/harness/theming/imagery.tsx
client/shop/styles/globals.css
packages/design-system/themes/shop-imagery.css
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
npx playwright test qa/tests/works/shop/theming-imagery.works.spec.ts --project=works-shop --reporter=line (16 s)
Running 12 tests using 8 workers
[1/12] [works-shop] › qa\tests\works\shop\theming-imagery.works.spec.ts:98:5 › a real item without a photo gets its category plate and a name
[2/12] [works-shop] › qa\tests\works\shop\theming-imagery.works.spec.ts:113:5 › a broken link ends in "Photo unavailable", with no broken-image icon
[3/12] [works-shop] › qa\tests\works\shop\theming-imagery.works.spec.ts:124:5 › loading holds the final frame, then the photo arrives without a layout shift
[4/12] [works-shop] › qa\tests\works\shop\theming-imagery.works.spec.ts:33:5 › tokens compute, and every frame measures its ratio
[5/12] [works-shop] › qa\tests\works\shop\theming-imagery.works.spec.ts:64:5 › a real photo, uploaded through the API, renders in the frame untouched
[6/12] [works-shop] › qa\tests\works\shop\theming-imagery.works.spec.ts:185:5 › captions keep 4.5:1 and the fallback glyph 3:1 on the plate
[7/12] [works-shop] › qa\tests\works\shop\theming-imagery.works.spec.ts:147:5 › contain shows the whole photo; cover fills the frame
[8/12] [works-shop] › qa\tests\works\shop\theming-imagery.works.spec.ts:171:5 › the hairline is an overlay over a loaded photo, and only when asked for
[9/12] [works-shop] › qa\tests\works\shop\theming-imagery.works.spec.ts:213:5 › spot inks keep to their registers; the line is 3 units with round caps
[10/12] [works-shop] › qa\tests\works\shop\theming-imagery.works.spec.ts:253:5 › the drop-off print says what it is and never "verified"
[11/12] [works-shop] › qa\tests\works\shop\theming-imagery.works.spec.ts:263:5 › the photo fades in over 240 ms, and appears at once under reduced motion
[12/12] [works-shop] › qa\tests\works\shop\theming-imagery.works.spec.ts:274:5 › the layer is shop-only: admin and kiosk do not define it
  12 passed (13.7s)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/theming-imagery.visual.spec.ts
run 1: PASS in 10 s (3 passed (7.9s))
run 2: PASS in 8 s (3 passed (6.7s))
run 3: PASS in 8 s (3 passed (6.7s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 (48 s)
[14/27] [rd-shop-390] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @shop/theming/imagery
[15/27] [rd-shop-390] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[16/27] [rd-shop-390] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[17/27] [rd-shop-390] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
[18/27] [rd-shop-768] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @shop/theming/iconography
[19/27] [rd-shop-768] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @shop/theming/imagery
[20/27] [rd-shop-768] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[21/27] [rd-shop-768] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[22/27] [rd-shop-768] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
[23/27] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @shop/theming/iconography
[24/27] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @shop/theming/imagery
[25/27] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[26/27] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[27/27] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
  27 passed (46.7s)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (6 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (55 s)
├ ○ /listings                            3.44 kB         453 kB
├ ○ /profile                             5.27 kB         420 kB
├ ○ /refunds/new                         8.13 kB         405 kB
├ ○ /sell                                8.64 kB         450 kB
└ ○ /wallet                              8.35 kB         492 kB
+ First Load JS shared by all             102 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.16 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:31616) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793378731287 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
