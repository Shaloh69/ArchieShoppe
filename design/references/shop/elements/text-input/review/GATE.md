# Gate: shop/elements/text-input

2026-10-30T17:59:07.541Z, at d556f8f + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
6 refs: ref-01-m3-text-field-anatomy.png, ref-02-govuk-prefix-suffix-error.png, ref-03-govuk-password-error.png, ref-04-govuk-character-count.png, ref-05-radix-text-field-search.png, ref-06-radix-text-field-variants.png
```

## PASS: 2 cited

```
client/shop/harness/registry.ts
client/shop/components/text-field/text-field.tsx
client/shop/harness/elements/text-input.tsx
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
npx playwright test qa/tests/works/shop/elements-text-input.works.spec.ts --project=works-shop --reporter=line (9 s)
Running 11 tests using 8 workers
[1/11] [works-shop] › qa\tests\works\shop\elements-text-input.works.spec.ts:87:5 › contrast: label, value, placeholder, hint, error and count >= 4.5:1, the edge >= 3:1, on paper-1 and paper-2
[2/11] [works-shop] › qa\tests\works\shop\elements-text-input.works.spec.ts:149:5 › disabled cannot be focused or typed in
[3/11] [works-shop] › qa\tests\works\shop\elements-text-input.works.spec.ts:118:5 › hover darkens the edge; focus by key or click is the 2 px ink edge, and the ring
[4/11] [works-shop] › qa\tests\works\shop\elements-text-input.works.spec.ts:49:5 › heights equal the button at each size; 10 px corner; 16 px text at sm and md
[5/11] [works-shop] › qa\tests\works\shop\elements-text-input.works.spec.ts:202:5 › search: a searchbox; clear and Escape empty it and keep focus
[6/11] [works-shop] › qa\tests\works\shop\elements-text-input.works.spec.ts:158:5 › amount: the number pad, the ₱ outside the value, a wheel changes nothing
[7/11] [works-shop] › qa\tests\works\shop\elements-text-input.works.spec.ts:173:5 › password: Show reveals and keeps focus, says so, and the form sends it hidden
[8/11] [works-shop] › qa\tests\works\shop\elements-text-input.works.spec.ts:62:5 › label, hint, error and count are wired to the control; a label click focuses it
[9/11] [works-shop] › qa\tests\works\shop\elements-text-input.works.spec.ts:224:5 › text area: the count follows typing, over the limit it says so and is invalid, nothing is cut
[10/11] [works-shop] › qa\tests\works\shop\elements-text-input.works.spec.ts:250:5 › real: register refusals come back from the API onto their fields; success is one User row
[11/11] [works-shop] › qa\tests\works\shop\elements-text-input.works.spec.ts:296:5 › real: the search count is the DB count of active items matching the term
  11 passed (7.9s)
```

## PASS: 6 stable (3 runs)

```
baselines: 105 files in design/baselines/redesign/shop/elements-text-input.visual.spec.ts
run 1: PASS in 20 s (27 passed (18.7s))
run 2: PASS in 23 s (27 passed (21.1s))
run 3: PASS in 21 s (27 passed (20.0s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 (95 s)
[62/75] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:20:5 › text-input harness @shop/elements/text-input
[63/75] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input text states @shop/elements/text-input
[64/75] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input error states @shop/elements/text-input
[65/75] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input amount states @shop/elements/text-input
[66/75] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input password states @shop/elements/text-input
[67/75] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input search states @shop/elements/text-input
[68/75] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input area states @shop/elements/text-input
[69/75] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:33:5 › text-input password toggle states and shown @shop/elements/text-input
[70/75] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:46:5 › text-input search clear states @shop/elements/text-input
[71/75] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @shop/theming/iconography
[72/75] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @shop/theming/imagery
[73/75] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[74/75] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[75/75] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
  75 passed (1.6m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (8 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (35 s)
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
(node:12460) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793383127695 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
