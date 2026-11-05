# Gate: components/connection-banner

2026-11-05T00:34:13.261Z, at 8f80c79 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-material-banner-offline-phone.png, ref-02-material-banner-offline-wide.png
```

## PASS: 2 cited

```
client/shop/harness/registry.ts
client/shop/components/connection-banner/connection-banner.css
client/shop/components/connection-banner/connection-banner.tsx
client/shop/harness/components/connection-banner.tsx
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
npx playwright test qa/tests/works/shop/components-connection-banner.works.spec.ts --project=works-shop --reporter=line (32 s)
Running 5 tests using 1 worker
[1/5] [works-shop] › qa\tests\works\shop\components-connection-banner.works.spec.ts:28:7 › connection banner › online: nothing drawn, and the real health check recorded when the shop was reached
[2/5] [works-shop] › qa\tests\works\shop\components-connection-banner.works.spec.ts:41:7 › connection banner › device offline shows "You're offline" at once; back online shows "Back online", which hides by itself
[3/5] [works-shop] › qa\tests\works\shop\components-connection-banner.works.spec.ts:59:7 › connection banner › UniThrift unreachable (aborted, then a 500) shows only after two failed checks
[4/5] [works-shop] › qa\tests\works\shop\components-connection-banner.works.spec.ts:88:7 › connection banner › Try again: a real request, busy while it runs, stays down while down, clears at once when the shop answers
[5/5] [works-shop] › qa\tests\works\shop\components-connection-banner.works.spec.ts:117:7 › connection banner › the banner pushes the content down, and Try again is reachable by Tab
  5 passed (30.0s)
```

## PASS: 6 stable (3 runs)

```
baselines: 18 files in design/baselines/redesign/shop/components-connection-banner.visual.spec.ts
run 1: PASS in 9 s (6 passed (6.7s))
run 2: PASS in 9 s (6 passed (6.7s))
run 3: PASS in 8 s (6 passed (6.4s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (374 s)
[294/306] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input search states @elements/text-input
[295/306] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input area states @elements/text-input
[296/306] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:33:5 › text-input password toggle states and shown @elements/text-input
[297/306] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:46:5 › text-input search clear states @elements/text-input
[298/306] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:25:5 › tooltip harness @elements/tooltip
[299/306] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:70:5 › tooltip icon button states @elements/tooltip
[300/306] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip info trigger states @elements/tooltip
[301/306] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip text trigger states @elements/tooltip
[302/306] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[303/306] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[304/306] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[305/306] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[306/306] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  4 skipped
  302 passed (6.2m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (7 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (35 s)
├ ○ /design-system                       4.11 kB         279 kB
├ ƒ /harness/[[...item]]                  125 kB         231 kB
├ ○ /history                               11 kB         435 kB
├ ƒ /item/[id]                           6.61 kB         418 kB
├ ○ /listings                            3.44 kB         453 kB
├ ○ /profile                             5.27 kB         420 kB
├ ○ /refunds/new                         8.13 kB         406 kB
├ ○ /sell                                8.64 kB         450 kB
└ ○ /wallet                              8.46 kB         493 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.17 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
