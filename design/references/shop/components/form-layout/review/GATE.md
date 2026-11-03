# Gate: shop/components/form-layout

2026-11-03T16:31:32.083Z, at 504e0ab + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
3 refs: ref-01-m3-contact-form.png, ref-02-fluent-required-fields.webp, ref-03-govuk-address-fieldset.png
```

## PASS: 2 cited

```
client/shop/components/form-layout/form-layout.css
client/shop/components/form-layout/form-layout.tsx
client/shop/harness/components/form-layout.tsx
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
npx playwright test qa/tests/works/shop/components-form-layout.works.spec.ts --project=works-shop --reporter=line (18 s)
Running 5 tests using 1 worker
[1/5] [works-shop] › qa\tests\works\shop\components-form-layout.works.spec.ts:39:7 › form layout › saves: the row has the new name, "Saved" shows and a reload reads it back
[2/5] [works-shop] › qa\tests\works\shop\components-form-layout.works.spec.ts:54:7 › form layout › refuses before sending: the summary takes focus, each link focuses its field, nothing is sent
[3/5] [works-shop] › qa\tests\works\shop\components-form-layout.works.spec.ts:84:7 › form layout › the API refuses: its reason is in the summary and the row is unchanged
[4/5] [works-shop] › qa\tests\works\shop\components-form-layout.works.spec.ts:102:7 › form layout › sending: the action is busy and the fields are off; a second submit sends nothing
[5/5] [works-shop] › qa\tests\works\shop\components-form-layout.works.spec.ts:137:7 › form layout › keyboard: fields in reading order, then Cancel, then Save; Enter submits
  5 passed (14.5s)
```

## PASS: 6 stable (3 runs)

```
baselines: 12 files in design/baselines/redesign/shop/components-form-layout.visual.spec.ts
run 1: PASS in 13 s (9 passed (10.8s))
run 2: PASS in 13 s (9 passed (10.7s))
run 3: PASS in 13 s (9 passed (11.2s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (353 s)
[255/264] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:33:5 › text-input password toggle states and shown @shop/elements/text-input
[256/264] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:46:5 › text-input search clear states @shop/elements/text-input
[257/264] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:25:5 › tooltip harness @shop/elements/tooltip
[258/264] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:70:5 › tooltip icon button states @shop/elements/tooltip
[259/264] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip info trigger states @shop/elements/tooltip
[260/264] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip text trigger states @shop/elements/tooltip
[261/264] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @shop/theming/iconography
[262/264] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @shop/theming/imagery
[263/264] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[264/264] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[265/264] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
  1 flaky
    [rd-shop-390] › qa\tests\visual\redesign\shop\components-form-layout.visual.spec.ts:19:5 › form layout harness @shop/components/form-layout 
  4 skipped
  259 passed (5.8m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (21 s)

npx tsc --noEmit -p . (6 s)
```

## PASS: 9 build

```
npx next build (57 s)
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
(node:32628) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793723458769 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
