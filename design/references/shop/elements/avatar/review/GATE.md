# Gate: shop/elements/avatar

2026-10-31T05:04:11.299Z, at aeb109e + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
5 refs: ref-01-radix-avatar-sizes.png, ref-02-radix-avatar-fallback.png, ref-03-radix-avatar-high-contrast.png, ref-04-shadcn-avatar-demo.png, ref-05-radix-card-avatar-name.png
```

## PASS: 2 cited

```
client/shop/harness/registry.ts
client/shop/components/avatar/avatar.css
client/shop/components/avatar/avatar.tsx
client/shop/harness/elements/avatar.tsx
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
npx playwright test qa/tests/works/shop/elements-avatar.works.spec.ts --project=works-shop --reporter=line (11 s)
Running 9 tests using 8 workers
[1/9] [works-shop] › qa\tests\works\shop\elements-avatar.works.spec.ts:143:5 › contrast: initials on manila, on ink and "+N" all 4.5:1 or better
[2/9] [works-shop] › qa\tests\works\shop\elements-avatar.works.spec.ts:125:5 › sizes: 24, 32, 40, 64 and 96 px circles; never squashed beside a long name at phone width
[3/9] [works-shop] › qa\tests\works\shop\elements-avatar.works.spec.ts:97:5 › initials: the first and last word's first letter, for every name in the DB and the edge cases
[4/9] [works-shop] › qa\tests\works\shop\elements-avatar.works.spec.ts:70:5 › decorative beside a name, an image alone; a group is one image naming its people
[5/9] [works-shop] › qa\tests\works\shop\elements-avatar.works.spec.ts:181:7 › real › upload: "Change photo" sends one request; the photo shows, the DB row has it, it is served same-origin; a GIF is refused first
[6/9] [works-shop] › qa\tests\works\shop\elements-avatar.works.spec.ts:159:5 › states: loading shows the initials, a loaded photo covers them, a broken one leaves them, no letters is the figure
[7/9] [works-shop] › qa\tests\works\shop\elements-avatar.works.spec.ts:240:7 › real › renamed: the initials follow the name the API serves
[8/9] [works-shop] › qa\tests\works\shop\elements-avatar.works.spec.ts:227:7 › real › broken: a photo URL that 404s falls back to the initials, never a broken image
[9/9] [works-shop] › qa\tests\works\shop\elements-avatar.works.spec.ts:255:7 › real › a real seller: name and initials, the review count and average, and the first three reviewers, as the DB has them
  9 passed (9.4s)
```

## PASS: 6 stable (3 runs)

```
baselines: 30 files in design/baselines/redesign/shop/elements-avatar.visual.spec.ts
run 1: PASS in 14 s (9 passed (12.4s))
run 2: PASS in 14 s (9 passed (11.6s))
run 3: PASS in 13 s (9 passed (11.4s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 (179 s)
[128/141] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:20:5 › text-input harness @shop/elements/text-input
[129/141] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input text states @shop/elements/text-input
[130/141] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input error states @shop/elements/text-input
[131/141] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input amount states @shop/elements/text-input
[132/141] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input password states @shop/elements/text-input
[133/141] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input search states @shop/elements/text-input
[134/141] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input area states @shop/elements/text-input
[135/141] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:33:5 › text-input password toggle states and shown @shop/elements/text-input
[136/141] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:46:5 › text-input search clear states @shop/elements/text-input
[137/141] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @shop/theming/iconography
[138/141] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @shop/theming/imagery
[139/141] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[140/141] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[141/141] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
  141 passed (3.0m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (6 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (34 s)
├ ○ /design-system                       4.11 kB         279 kB
├ ƒ /harness/[[...item]]                   55 kB         161 kB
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
