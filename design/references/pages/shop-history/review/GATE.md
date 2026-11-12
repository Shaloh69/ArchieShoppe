# Gate: pages/shop-history

2026-11-12T16:44:47.285Z, at e6ce20d5 + uncommitted changes. Verdict: **FAIL**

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

## FAIL: 5 works

```
npx playwright test qa/tests/works/shop/pages-history.works.spec.ts --project=works-shop --reporter=line (90 s)
    Error Context: design\screenshots\test-runs\pages-history.works-orders-7f18a-t-a-refund-goes-to-the-form-works-shop\error-context.md
[4/13] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:68:7 › orders › the seller sees it under Sales and never the buyer's code
[5/13] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:80:7 › orders › the tab is the URL
[6/13] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:90:7 › orders › E1.4: where a return stands, for the buyer and the seller, from the real API
[7/13] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:135:7 › orders › Cancel order: Keep it changes nothing; confirmed, every peso back, the order Cancelled, the code gone
[8/13] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:162:7 › orders › Cancel order is refused once the locker was opened: the dialog says so and nothing moves
[9/13] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:179:7 › orders › E11.15: pick up by the 48 h deadline; after a real pickup, report a problem by the window end, no Cancel, All good completes and pays the seller once
[10/13] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:249:7 › orders › E11.15: not picked up by the deadline: the buyer reads it was cancelled and paid back, the seller that it is back on sale
[11/13] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:294:7 › orders › E11.16: the buyer reports a problem: validated, saved, the line shows it, and the admin's answer comes back
[12/13] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:316:7 › orders › E11.16: the seller reports the buyer from Sales (with a photo), and the other side sees nothing of it
[13/13] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:347:7 › orders › E11.23: the seller contests a refund request with a note and a photo, and agrees to another; each is answered once
  1 failed
    [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:53:7 › orders › a purchase shows its status and the API's pickup code; Request a refund goes to the form 
  10 did not run
  2 passed (1.5m)
```

## PASS: 6 stable (3 runs)

```
baselines: 108 files in design/baselines/redesign/shop/pages-history.visual.spec.ts
run 1: PASS in 166 s (54 passed (2.7m))
run 2: PASS in 90 s (54 passed (1.5m))
run 3: PASS in 95 s (54 passed (1.6m))
```

## FAIL: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=3 --retries=1 (801 s)
[757/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-mascot.visual.spec.ts:9:5 › mascot harness @sprites/mascot
[758/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-onboarding-art.visual.spec.ts:9:5 › onboarding art harness @sprites/onboarding-art
[759/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[760/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[761/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[762/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[763/759] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  2 failed
    [visual-shop] › qa\tests\visual\shop-visual.spec.ts:56:7 › shop — buyer routes › item detail ───
    [visual-shop] › qa\tests\visual\shop-visual.spec.ts:102:7 › shop — demo history account routes › history 
  2 flaky
    [rd-shop-768] › qa\tests\visual\redesign\shop\pages-sell.visual.spec.ts:77:5 › sell details @pages/shop-sell 
    [rd-shop-768] › qa\tests\visual\redesign\shop\pages-sell.visual.spec.ts:83:5 › sell field errors @pages/shop-sell 
  4 skipped
  751 passed (13.3m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (16 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (39 s)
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
(node:24852) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///E:/UniThrift/dev/client/shop/hero.ts?id=1794501862282 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to E:\UniThrift\dev\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
