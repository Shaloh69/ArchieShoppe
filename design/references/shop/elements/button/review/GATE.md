# Gate: shop/elements/button

2026-10-30T17:22:52.219Z, at 9db9045 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
4 refs: ref-01-m3-button-configurations.png, ref-02-m3-state-layers.png, ref-03-radix-themes-variants.png, ref-04-radix-themes-loading.png
```

## PASS: 2 cited

```
client/shop/harness/registry.ts
client/shop/components/button/button.tsx
client/shop/harness/elements/button.tsx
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
npx playwright test qa/tests/works/shop/elements-button.works.spec.ts --project=works-shop --reporter=line (9 s)
Running 8 tests using 8 workers
[1/8] [works-shop] › qa\tests\works\shop\elements-button.works.spec.ts:58:5 › sizes: 36 / 44 / 52 px tall, 10 px radius, Figtree 600 at the body tokens
[2/8] [works-shop] › qa\tests\works\shop\elements-button.works.spec.ts:126:5 › the ink ring shows by keyboard, not after a mouse click
[3/8] [works-shop] › qa\tests\works\shop\elements-button.works.spec.ts:145:5 › a live button fires on click, Enter and Space; disabled and loading never do
[4/8] [works-shop] › qa\tests\works\shop\elements-button.works.spec.ts:107:5 › hover lays an 8 % layer, press 14 % and a 1 px drop on the bevelled variants only
[5/8] [works-shop] › qa\tests\works\shop\elements-button.works.spec.ts:168:5 › loading keeps the exact width, aria-busy and the accessible name; disabled is not focusable
[6/8] [works-shop] › qa\tests\works\shop\elements-button.works.spec.ts:76:5 › every variant computes its tokens, label contrast >= 4.5:1, the outline edge >= 3:1 on paper-1 and paper-2
[7/8] [works-shop] › qa\tests\works\shop\elements-button.works.spec.ts:195:5 › real: a double-clicked top-up request sends one request and makes one row
[8/8] [works-shop] › qa\tests\works\shop\elements-button.works.spec.ts:185:5 › ButtonLink is a real link and navigates
  8 passed (7.6s)
```

## PASS: 6 stable (3 runs)

```
baselines: 78 files in design/baselines/redesign/shop/elements-button.visual.spec.ts
run 1: PASS in 19 s (21 passed (17.8s))
run 2: PASS in 23 s (21 passed (21.1s))
run 3: PASS in 21 s (21 passed (19.3s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 (72 s)
[35/48] [rd-shop-768] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[36/48] [rd-shop-768] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
[37/48] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-button.visual.spec.ts:13:5 › button harness @shop/elements/button
[38/48] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-button.visual.spec.ts:20:7 › button primary states @shop/elements/button
[39/48] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-button.visual.spec.ts:20:7 › button secondary states @shop/elements/button
[40/48] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-button.visual.spec.ts:20:7 › button outline states @shop/elements/button
[41/48] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-button.visual.spec.ts:20:7 › button ghost states @shop/elements/button
[42/48] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-button.visual.spec.ts:20:7 › button danger states @shop/elements/button
[43/48] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-button.visual.spec.ts:27:5 › button link states @shop/elements/button
[44/48] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @shop/theming/iconography
[45/48] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @shop/theming/imagery
[46/48] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[47/48] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[48/48] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
  48 passed (1.2m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (7 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (43 s)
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
(node:17360) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793380944755 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
