# Gate: shop/components/nav

2026-11-01T13:35:59.062Z, at e49c282 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
5 refs: ref-01-m3-nav-bar-active.png, ref-02-m3-nav-bar-badges.png, ref-03-apple-ipad-top-tab-bar.png, ref-04-apple-tab-bar-five.png, ref-05-govuk-service-navigation.png
```

## PASS: 2 cited

```
client/shop/harness/registry.ts
client/shop/components/nav/nav.css
client/shop/components/nav/nav.tsx
client/shop/harness/components/nav.tsx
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
npx playwright test qa/tests/works/shop/components-nav.works.spec.ts --project=works-shop --reporter=line (16 s)
Running 5 tests using 1 worker
[1/5] [works-shop] › qa\tests\works\shop\components-nav.works.spec.ts:47:7 › nav › signed out: Log in and Sign up, nothing of an account, no bottom bar
[2/5] [works-shop] › qa\tests\works\shop\components-nav.works.spec.ts:60:7 › nav › a buyer: the API's balance, the API's saved count as it changes, no Sell or Listings
[3/5] [works-shop] › qa\tests\works\shop\components-nav.works.spec.ts:102:7 › nav › a seller: Sell and Listings too, the DB's role, and the links go there
[4/5] [works-shop] › qa\tests\works\shop\components-nav.works.spec.ts:123:7 › nav › on a phone the bottom bar carries the seller's five and goes where it says
[5/5] [works-shop] › qa\tests\works\shop\components-nav.works.spec.ts:141:7 › nav › the current destination follows the route: an item is Browse, a refund Orders, the wallet the balance
  5 passed (14.0s)
```

## PASS: 6 stable (3 runs)

```
baselines: 50 files in design/baselines/redesign/shop/components-nav.visual.spec.ts
run 1: PASS in 22 s (4 skipped;   14 passed (20.4s))
run 2: PASS in 22 s (4 skipped;   14 passed (20.3s))
run 3: PASS in 22 s (4 skipped;   14 passed (20.4s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 (226 s)
[180/192] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input search states @shop/elements/text-input
[181/192] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:26:7 › text-input area states @shop/elements/text-input
[182/192] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:33:5 › text-input password toggle states and shown @shop/elements/text-input
[183/192] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-text-input.visual.spec.ts:46:5 › text-input search clear states @shop/elements/text-input
[184/192] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:25:5 › tooltip harness @shop/elements/tooltip
[185/192] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:70:5 › tooltip icon button states @shop/elements/tooltip
[186/192] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip info trigger states @shop/elements/tooltip
[187/192] [rd-shop-1440] › qa\tests\visual\redesign\shop\elements-tooltip.visual.spec.ts:78:7 › toggletip text trigger states @shop/elements/tooltip
[188/192] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @shop/theming/iconography
[189/192] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @shop/theming/imagery
[190/192] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @shop/theming/palette
[191/192] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @shop/theming/spacing-radius-shadow
[192/192] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @shop/theming/typography
  4 skipped
  188 passed (3.7m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (7 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (32 s)
├ ○ /design-system                       4.11 kB         279 kB
├ ƒ /harness/[[...item]]                 72.6 kB         178 kB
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
