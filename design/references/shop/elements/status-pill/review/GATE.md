# Gate: shop/elements/status-pill

2026-10-31T04:20:30.717Z, at c5382a4 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
3 refs: ref-01-govuk-tag-status-table.png, ref-02-carbon-status-icons.png, ref-03-primer-statelabel-variants.png
```

## PASS: 2 cited

```
client/shop/harness/registry.ts
client/shop/components/status-pill/status-pill.css
client/shop/components/status-pill/status-pill.tsx
client/shop/harness/elements/status-pill.tsx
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
npx playwright test qa/tests/works/shop/elements-status-pill.works.spec.ts --project=works-shop --reporter=line (22 s)
Running 9 tests using 7 workers
[1/9] [works-shop] › qa\tests\works\shop\elements-status-pill.works.spec.ts:60:5 › a pill is text with a glyph: no role, not focusable, the glyph hidden, the word heard
[2/9] [works-shop] › qa\tests\works\shop\elements-status-pill.works.spec.ts:86:5 › the map covers every status enum value in the schema and every top-up status in the DB
[3/9] [works-shop] › qa\tests\works\shop\elements-status-pill.works.spec.ts:108:5 › sizes: 20, 24 and 32 px tall with 12, 14 and 16 px glyphs; tight corners, never a chip's pill
[4/9] [works-shop] › qa\tests\works\shop\elements-status-pill.works.spec.ts:125:5 › contrast: every word on its ground 4.5:1, subtle and bold; a pill never vanishes into its paper
[5/9] [works-shop] › qa\tests\works\shop\elements-status-pill.works.spec.ts:152:5 › in a list the row is the link: Tab goes row to row past the pills, the ring shows on the row
[6/9] [works-shop] › qa\tests\works\shop\elements-status-pill.works.spec.ts:167:5 › a status changing in place fades in (once, not on load) and is still the word
[7/9] [works-shop] › qa\tests\works\shop\elements-status-pill.works.spec.ts:182:7 › real › top-ups: both "Awaiting approval", then "Added" and "Rejected" as the admin decided; DB and balance agree
[8/9] [works-shop] › qa\tests\works\shop\elements-status-pill.works.spec.ts:216:7 › real › an order: "Ready for pickup" to its buyer, "Awaiting pickup" to its seller, then refund requested and denied, settled
[9/9] [works-shop] › qa\tests\works\shop\elements-status-pill.works.spec.ts:266:7 › real › a cash-out: "Requested", then "Denied" as the admin decided; the DB row is DENIED and the money is back
  9 passed (20.5s)
```

## PASS: 6 stable (3 runs)

```
baselines: 18 files in design/baselines/redesign/shop/elements-status-pill.visual.spec.ts
run 1: PASS in 11 s (6 passed (9.0s))
run 2: PASS in 10 s (6 passed (8.7s))
run 3: PASS in 11 s (6 passed (9.4s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 (183 s)
[119/132] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:20:5 › text-input harness @shop/elements/text-input
[120/132] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input text states @shop/elements/text-input
[121/132] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input error states @shop/elements/text-input
[122/132] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input amount states @shop/elements/text-input
[123/132] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input password states @shop/elements/text-input
[124/132] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input search states @shop/elements/text-input
[125/132] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input area states @shop/elements/text-input
[126/132] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:33:5 › text-input password toggle states and shown @shop/elements/text-input
[127/132] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:46:5 › text-input search clear states @shop/elements/text-input
[128/132] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @shop/theming/iconography
[129/132] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @shop/theming/imagery
[130/132] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[131/132] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[132/132] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
  132 passed (3.0m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (9 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (49 s)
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
(node:22272) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793420400406 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
