# Gate: shop/elements/checkbox-radio-switch

2026-10-30T20:04:30.899Z, at d456bcb + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
5 refs: ref-01-govuk-radios-hint.png, ref-02-govuk-checkboxes-error.png, ref-03-radix-radio-cards.png, ref-04-radix-switch-alignment.png, ref-05-shadcn-checkbox-demo.png
```

## PASS: 2 cited

```
client/shop/components/choice/choice.css
client/shop/components/choice/choice.tsx
client/shop/harness/elements/checkbox-radio-switch.tsx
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
npx playwright test qa/tests/works/shop/elements-checkbox-radio-switch.works.spec.ts --project=works-shop --reporter=line (15 s)
Running 8 tests using 5 workers
[1/8] [works-shop] › qa\tests\works\shop\elements-checkbox-radio-switch.works.spec.ts:81:5 › keyboard: Tab enters a radio group on its checked radio, arrows choose and skip disabled, Space toggles
[2/8] [works-shop] › qa\tests\works\shop\elements-checkbox-radio-switch.works.spec.ts:46:5 › groups, names, descriptions, mixed and switch semantics
[3/8] [works-shop] › qa\tests\works\shop\elements-checkbox-radio-switch.works.spec.ts:144:7 › real › register: the role radio, chosen by arrow keys, makes a SELLER row
[4/8] [works-shop] › qa\tests\works\shop\elements-checkbox-radio-switch.works.spec.ts:63:5 › the whole row is the target, at least 44 px tall; a card too
[5/8] [works-shop] › qa\tests\works\shop\elements-checkbox-radio-switch.works.spec.ts:118:5 › contrast: edges 3:1 on paper-1 and paper-2; labels, hints 4.5:1; the check on its fill
[6/8] [works-shop] › qa\tests\works\shop\elements-checkbox-radio-switch.works.spec.ts:171:7 › real › plan: the card chosen is the plan paid for, its end date, and exactly its price
[7/8] [works-shop] › qa\tests\works\shop\elements-checkbox-radio-switch.works.spec.ts:198:7 › real › filter: Like new and Good show the DB's count of those for sale
[8/8] [works-shop] › qa\tests\works\shop\elements-checkbox-radio-switch.works.spec.ts:215:7 › real › switch: "Show removed listings" shows the DB's rows for the seller, off and on
  8 passed (13.1s)
```

## PASS: 6 stable (3 runs)

```
baselines: 66 files in design/baselines/redesign/shop/elements-checkbox-radio-switch.visual.spec.ts
run 1: PASS in 15 s (18 passed (13.7s))
run 2: PASS in 15 s (18 passed (13.4s))
run 3: PASS in 16 s (18 passed (14.7s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 (136 s)
[101/114] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:20:5 › text-input harness @shop/elements/text-input
[102/114] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input text states @shop/elements/text-input
[103/114] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input error states @shop/elements/text-input
[104/114] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input amount states @shop/elements/text-input
[105/114] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input password states @shop/elements/text-input
[106/114] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input search states @shop/elements/text-input
[107/114] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input area states @shop/elements/text-input
[108/114] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:33:5 › text-input password toggle states and shown @shop/elements/text-input
[109/114] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:46:5 › text-input search clear states @shop/elements/text-input
[110/114] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @shop/theming/iconography
[111/114] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @shop/theming/imagery
[112/114] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[113/114] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[114/114] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
  114 passed (2.2m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (8 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (34 s)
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
(node:22184) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793390650207 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
