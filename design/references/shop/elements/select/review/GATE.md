# Gate: shop/elements/select

2026-10-30T19:46:50.791Z, at 9232de0 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
5 refs: ref-01-govuk-select-default.png, ref-02-govuk-select-error.png, ref-03-chrome-customizable-select-triggers.png, ref-04-shadcn-select-open.png, ref-05-radix-select-open-popper.png
```

## PASS: 2 cited

```
client/shop/components/select/select.css
client/shop/components/select/select.tsx
client/shop/harness/elements/select.tsx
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
npx playwright test qa/tests/works/shop/elements-select.works.spec.ts --project=works-shop --reporter=line (8 s)
Running 8 tests using 8 workers
[1/8] [works-shop] › qa\tests\works\shop\elements-select.works.spec.ts:49:5 › label, hint and error are wired to a real select
[2/8] [works-shop] › qa\tests\works\shop\elements-select.works.spec.ts:68:5 › heights equal the text field and the button at each size; 10 px corner; 16 px text
[3/8] [works-shop] › qa\tests\works\shop\elements-select.works.spec.ts:112:5 › keyboard: Tab rings it, Enter opens below it, arrows move, Enter chooses, Escape keeps the old value
[4/8] [works-shop] › qa\tests\works\shop\elements-select.works.spec.ts:83:5 › contrast: label, value, placeholder hint, error and rows 4.5:1; the edge 3:1
[5/8] [works-shop] › qa\tests\works\shop\elements-select.works.spec.ts:152:5 › mouse: a click opens it, a click on a row chooses it, the field reads the row
[6/8] [works-shop] › qa\tests\works\shop\elements-select.works.spec.ts:174:5 › real: a sell form refuses "Choose…", then lists with the chosen category and condition
[7/8] [works-shop] › qa\tests\works\shop\elements-select.works.spec.ts:223:5 › real: sort and category selects show what the DB holds, in its order
[8/8] [works-shop] › qa\tests\works\shop\elements-select.works.spec.ts:166:5 › the shop’s lists carry the API’s values, not its words
  8 passed (6.3s)
```

## PASS: 6 stable (3 runs)

```
baselines: 63 files in design/baselines/redesign/shop/elements-select.visual.spec.ts
run 1: PASS in 18 s (21 passed (16.0s))
run 2: PASS in 19 s (21 passed (17.1s))
run 3: PASS in 19 s (21 passed (17.3s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 (127 s)
[83/96] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:20:5 › text-input harness @shop/elements/text-input
[84/96] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input text states @shop/elements/text-input
[85/96] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input error states @shop/elements/text-input
[86/96] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input amount states @shop/elements/text-input
[87/96] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input password states @shop/elements/text-input
[88/96] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input search states @shop/elements/text-input
[89/96] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input area states @shop/elements/text-input
[90/96] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:33:5 › text-input password toggle states and shown @shop/elements/text-input
[91/96] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:46:5 › text-input search clear states @shop/elements/text-input
[92/96] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @shop/theming/iconography
[93/96] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @shop/theming/imagery
[94/96] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[95/96] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[96/96] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
  96 passed (2.1m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (8 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (43 s)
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
(node:26552) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793389583700 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
