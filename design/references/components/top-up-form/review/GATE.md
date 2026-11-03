# Gate: components/top-up-form

2026-11-03T18:35:08.007Z, at cdcebfa + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-dribbble-simple-top-up.jpg, ref-02-govuk-confirmation-page.png
```

## PASS: 2 cited

```
client/shop/harness/registry.ts
client/shop/components/top-up-form/top-up-form.css
client/shop/components/top-up-form/top-up-form.tsx
client/shop/harness/components/top-up-form.tsx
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
npx playwright test qa/tests/works/shop/components-top-up-form.works.spec.ts --project=works-shop --reporter=line (18 s)
Running 5 tests using 1 worker
[1/5] [works-shop] › qa\tests\works\shop\components-top-up-form.works.spec.ts:69:7 › top-up form › a valid amount sends centavos and creates a real pending request; the balance does not move
[2/5] [works-shop] › qa\tests\works\shop\components-top-up-form.works.spec.ts:98:7 › top-up form › chips fill the field, the field's value is what is sent, and the limits come from payment-options
[3/5] [works-shop] › qa\tests\works\shop\components-top-up-form.works.spec.ts:119:7 › top-up form › bad entries are refused in the page, with the error summary, and nothing is sent
[4/5] [works-shop] › qa\tests\works\shop\components-top-up-form.works.spec.ts:144:7 › top-up form › the API's refusals are shown as written and create nothing: 409, 503, offline
[5/5] [works-shop] › qa\tests\works\shop\components-top-up-form.works.spec.ts:181:7 › top-up form › Copy puts the reference on the clipboard and announces it; only an admin's approval raises the balance, by the amount
  5 passed (15.0s)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/components-top-up-form.visual.spec.ts
run 1: PASS in 10 s (3 passed (7.9s))
run 2: PASS in 14 s (3 passed (11.6s))
run 3: PASS in 14 s (3 passed (9.2s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (392 s)
[270/282] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input search states @elements/text-input
[271/282] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input area states @elements/text-input
[272/282] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:33:5 › text-input password toggle states and shown @elements/text-input
[273/282] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:46:5 › text-input search clear states @elements/text-input
[274/282] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:25:5 › tooltip harness @elements/tooltip
[275/282] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:70:5 › tooltip icon button states @elements/tooltip
[276/282] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip info trigger states @elements/tooltip
[277/282] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip text trigger states @elements/tooltip
[278/282] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[279/282] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[280/282] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[281/282] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[282/282] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  4 skipped
  278 passed (6.5m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (9 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (31 s)
├ ○ /design-system                       4.11 kB         279 kB
├ ƒ /harness/[[...item]]                  101 kB         207 kB
├ ○ /history                             10.8 kB         435 kB
├ ƒ /item/[id]                           6.61 kB         418 kB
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
```
