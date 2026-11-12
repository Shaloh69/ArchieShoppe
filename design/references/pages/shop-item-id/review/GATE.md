# Gate: pages/shop-item-id

2026-11-12T18:02:53.908Z, at a0e38a23 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/shop/app/(rebuilt)/item/[id]/page.tsx
client/shop/components/shop-item/shop-item.css
client/shop/components/shop-item/shop-item.tsx
client/shop/harness/pages/shop-item-id.tsx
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
npx playwright test qa/tests/works/shop/pages-item-id.works.spec.ts --project=works-shop --reporter=line (64 s)
Running 11 tests using 1 worker
[1/11] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:21:7 › item detail › shows the API's item; signed out the buy button goes to log in
[2/11] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:36:7 › item detail › E11.3: the gallery shows the listing photos in their order, and the buyer moves through them
[3/11] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:53:7 › item detail › an unknown id is the not-found state
[4/11] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:59:7 › item detail › a buyer without enough balance is sent to top up, and the plan says how much is missing
[5/11] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:69:7 › item detail › the seller sees 'This is your listing'
[6/11] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:77:7 › item detail › buying pays from the wallet, creates the order and lands on history
[7/11] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:98:7 › item detail › a purchase the API refuses is said inside the dialog and nothing is charged
[8/11] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:122:7 › item detail › saving writes the wishlist row
[9/11] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:136:7 › item detail › E5.3: a stocked listing says how many are left and buys a quantity
[10/11] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:154:7 › item detail › E11.18: a signed-in buyer reports a listing (validated, one open); the seller never sees the button
[11/11] [works-shop] › qa\tests\works\shop\pages-item-id.works.spec.ts:188:7 › item detail › E11.25: the reviewed seller replies once under a review on their own listing; the buyer is told
  11 passed (1.0m)
```

## PASS: 6 stable (3 runs)

```
baselines: 54 files in design/baselines/redesign/shop/pages-item-id.visual.spec.ts
run 1: PASS in 31 s (27 passed (29.1s))
run 2: PASS in 33 s (27 passed (31.8s))
run 3: PASS in 34 s (27 passed (31.9s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=3 --retries=1 (789 s)
[747/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:43:7 › wallet activity loading @pages/shop-wallet
[748/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:53:7 › wallet topup tab @pages/shop-wallet
[749/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:53:7 › wallet cashout tab @pages/shop-wallet
[750/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-empty-state-art.visual.spec.ts:9:5 › empty-state art harness @sprites/empty-state-art
[751/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:10:5 › icon set harness @sprites/icon-set
[752/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:17:5 › icon set copy cell states @sprites/icon-set
[753/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-mascot.visual.spec.ts:9:5 › mascot harness @sprites/mascot
[754/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-onboarding-art.visual.spec.ts:9:5 › onboarding art harness @sprites/onboarding-art
[755/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[756/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[757/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[758/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[759/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  4 skipped
  755 passed (13.1m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (13 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (35 s)
├ ○ /refunds/new                         6.31 kB         180 kB
├ ○ /sell                                5.19 kB         186 kB
├ ○ /wallet                              3.43 kB         193 kB
├ ○ /wallet/cashout                        139 B         103 kB
└ ○ /wallet/top-up                         139 B         103 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)           2.4 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:31676) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///E:/UniThrift/dev/client/shop/hero.ts?id=1794506550724 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to E:\UniThrift\dev\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
