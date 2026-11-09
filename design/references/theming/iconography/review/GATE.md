# Gate: theming/iconography

2026-11-09T16:05:08.166Z, at 91efa63 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
5 refs: ref-01-m3-icon-grid-1000.png, ref-02-m3-live-area.png, ref-03-apple-sf-weights-scales.png, ref-04-apple-sf-variants.png, ref-05-m3-consistent-style.png
```

## PASS: 2 cited

```
client/shop/components/icon/glyphs.tsx
client/shop/components/icon/icon.tsx
client/shop/components/icon/map.ts
client/shop/harness/registry.ts
client/shop/harness/theming/iconography.tsx
client/shop/styles/globals.css
packages/design-system/themes/shop-icon.css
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
npx playwright test qa/tests/works/shop/theming-iconography.works.spec.ts --project=works-shop --reporter=line (22 s)
Running 10 tests using 8 workers
[1/10] [works-shop] › qa\tests\works\shop\theming-iconography.works.spec.ts:29:5 › every size token computes its value, and the icon renders at it with its default weight
[2/10] [works-shop] › qa\tests\works\shop\theming-iconography.works.spec.ts:42:5 › the rendered stroke is 1.5 / 1.25 / 1.5 / 2 / 3 px at xs..xl, never under 1.25
[3/10] [works-shop] › qa\tests\works\shop\theming-iconography.works.spec.ts:129:5 › duotone: the back layer is marigold tag-9 at 0.45, the front the text colour
[4/10] [works-shop] › qa\tests\works\shop\theming-iconography.works.spec.ts:55:5 › our glyphs: Phosphor's stroke, round caps and joins, ink inside the 24..232 live area
[5/10] [works-shop] › qa\tests\works\shop\theming-iconography.works.spec.ts:157:5 › every tone keeps 3:1 against paper-1, paper-2 and paper-3
[6/10] [works-shop] › qa\tests\works\shop\theming-iconography.works.spec.ts:98:5 › outline to fill: a tab and the saved toggle swap their glyph, not only their colour
[7/10] [works-shop] › qa\tests\works\shop\theming-iconography.works.spec.ts:180:5 › a11y: decorative icons are hidden, a labelled one is an img with its name
[8/10] [works-shop] › qa\tests\works\shop\theming-iconography.works.spec.ts:197:5 › icon buttons: named, 44px, reached by Tab in order with a focus ring; disabled is skipped
[9/10] [works-shop] › qa\tests\works\shop\theming-iconography.works.spec.ts:224:5 › additive: the scrapped icons still render
[10/10] [works-shop] › qa\tests\works\shop\theming-iconography.works.spec.ts:234:5 › the layer is ONE template: admin carries the shop icon layer with the same values (rule 2a, 2026-11-08)
  10 passed (20.0s)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/theming-iconography.visual.spec.ts
run 1: PASS in 7 s (3 passed (5.0s))
run 2: PASS in 7 s (3 passed (5.1s))
run 3: PASS in 7 s (3 passed (5.5s))
```

## PASS: 7 suite

```
shared batch run at 91efa63b (suite-shop-91efa63b.json):
npx playwright test --project=visual-shop --update-snapshots=none --reporter=line --workers=3 --retries=1 (784 s)
Running 681 tests using 3 workers
  4 skipped
  677 passed (13.0m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (13 s)

npx tsc --noEmit -p . (5 s)
```

## PASS: 9 build

```
npx next build (41 s)
├ ○ /lockers                              4.8 kB         180 kB
├ ○ /messages                            8.65 kB         184 kB
├ ○ /penalties                           4.46 kB         183 kB
├ ○ /profile                             4.57 kB         178 kB
├ ○ /refunds/new                         4.95 kB         179 kB
├ ○ /sell                                5.19 kB         185 kB
├ ○ /wallet                              1.81 kB         192 kB
├ ○ /wallet/cashout                        139 B         103 kB
└ ○ /wallet/top-up                         139 B         103 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.38 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
