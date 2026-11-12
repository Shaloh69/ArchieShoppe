# Gate: pages/shop-history

2026-11-11T18:07:42.238Z, at e2387b2e. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/shop/app/(rebuilt)/history/page.tsx
client/shop/components/shop-history/shop-history.css
client/shop/components/shop-history/shop-history.tsx
client/shop/harness/pages/shop-history.tsx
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
npx playwright test qa/tests/works/shop/pages-history.works.spec.ts --project=works-shop --reporter=line (50 s)
Running 10 tests using 1 worker
[1/10] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:41:7 › orders › signed out shows the log-in gate
[2/10] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:46:7 › orders › a buyer with no orders sees the empty state
[3/10] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:53:7 › orders › a purchase shows its status and the API's pickup code; Request a refund goes to the form
[4/10] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:68:7 › orders › the seller sees it under Sales and never the buyer's code
[5/10] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:80:7 › orders › the tab is the URL
[6/10] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:90:7 › orders › E1.4: where a return stands, for the buyer and the seller, from the real API
[7/10] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:135:7 › orders › Cancel order: Keep it changes nothing; confirmed, every peso back, the order Cancelled, the code gone
[8/10] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:162:7 › orders › Cancel order is refused once the locker was opened: the dialog says so and nothing moves
[9/10] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:179:7 › orders › E11.15: pick up by the 48 h deadline; after a real pickup, report a problem by the window end, no Cancel, All good completes and pays the seller once
[10/10] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:249:7 › orders › E11.15: not picked up by the deadline: the buyer reads it was cancelled and paid back, the seller that it is back on sale
  10 passed (45.8s)
[works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:249:7 › orders › E11.15: not picked up by the deadline: the buyer reads it was cancelled and paid back, the seller that it is back on sale
(node:87636) [DEP0190] DeprecationWarning: Passing args to a child process with shell option true can lead to security vulnerabilities, as the arguments are not escaped, only concatenated.
(Use `node --trace-deprecation ...` to show where the warning was created)
```

## PASS: 6 stable (3 runs)

```
baselines: 78 files in design/baselines/redesign/shop/pages-history.visual.spec.ts
run 1: PASS in 58 s (39 passed (56.7s))
run 2: PASS in 60 s (39 passed (58.4s))
run 3: PASS in 60 s (39 passed (58.0s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (1043 s)
[723/735] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:43:7 › wallet activity loading @pages/shop-wallet
[724/735] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:53:7 › wallet topup tab @pages/shop-wallet
[725/735] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-wallet.visual.spec.ts:53:7 › wallet cashout tab @pages/shop-wallet
[726/735] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-empty-state-art.visual.spec.ts:9:5 › empty-state art harness @sprites/empty-state-art
[727/735] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:10:5 › icon set harness @sprites/icon-set
[728/735] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:17:5 › icon set copy cell states @sprites/icon-set
[729/735] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-mascot.visual.spec.ts:9:5 › mascot harness @sprites/mascot
[730/735] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-onboarding-art.visual.spec.ts:9:5 › onboarding art harness @sprites/onboarding-art
[731/735] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[732/735] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[733/735] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[734/735] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[735/735] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  4 skipped
  731 passed (17.4m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (8 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (36 s)
├ ○ /lockers                              4.8 kB         180 kB
├ ○ /messages                            8.65 kB         184 kB
├ ○ /penalties                           4.58 kB         184 kB
├ ○ /profile                             5.62 kB         180 kB
├ ○ /refunds/new                         6.31 kB         180 kB
├ ○ /sell                                5.19 kB         186 kB
├ ○ /wallet                              1.81 kB         193 kB
├ ○ /wallet/cashout                        139 B         103 kB
└ ○ /wallet/top-up                         139 B         103 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.39 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
