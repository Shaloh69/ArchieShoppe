# Gate: pages/shop-browse

2026-11-05T16:18:19.529Z, at c9a921c + uncommitted changes. Verdict: **FAIL**

## FAIL: 1 references

```
reuses pages/shop-home, which has no passing review/GATE.md
"What we take" does not name the reused item pages/shop-home
reuses components/filter-bar, which has no passing review/GATE.md
"What we take" does not name the reused item components/filter-bar
reuses components/item-card, which has no passing review/GATE.md
"What we take" does not name the reused item components/item-card
reuses components/state-block, which has no passing review/GATE.md
"What we take" does not name the reused item components/state-block
reuses loading/skeletons, which has no passing review/GATE.md
"What we take" does not name the reused item loading/skeletons
reuses motion/list-entrance, which has no passing review/GATE.md
"What we take" does not name the reused item motion/list-entrance
NOTES.md "## What we deliberately do not take" is empty or missing
NOTES.md "## Our states to design" is empty or missing
```

## PASS: 2 cited

```
client/shop/app/(rebuilt)/browse/page.tsx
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
npx playwright test qa/tests/works/shop/pages-browse.works.spec.ts --project=works-shop --reporter=line (28 s)
Running 6 tests using 1 worker
[1/6] [works-shop] › qa\tests\works\shop\pages-browse.works.spec.ts:23:7 › browse › the list, total and category counts are the API's
[2/6] [works-shop] › qa\tests\works\shop\pages-browse.works.spec.ts:33:7 › browse › a category tile filters through the URL and equals the API
[3/6] [works-shop] › qa\tests\works\shop\pages-browse.works.spec.ts:45:7 › browse › a search with no match shows the filtered empty state; Clear filters restores the list
[4/6] [works-shop] › qa\tests\works\shop\pages-browse.works.spec.ts:54:7 › browse › Load more appends the next page and stops at the total
[5/6] [works-shop] › qa\tests\works\shop\pages-browse.works.spec.ts:69:7 › browse › the API failing shows the error state; Try again recovers
[6/6] [works-shop] › qa\tests\works\shop\pages-browse.works.spec.ts:80:7 › browse › a new activated listing comes first
  6 passed (20.7s)
```

## FAIL: 6 stable (3 runs)

```
baselines: 30 files in design/baselines/redesign/shop/pages-browse.visual.spec.ts
run 1: FAIL in 86 s (8 failed;   7 passed (1.3m))
[3/15] [rd-shop-390] › qa\tests\visual\redesign\shop\pages-browse.visual.spec.ts:12:7 › browse error @pages/shop-browse
[6/15] [rd-shop-768] › qa\tests\visual\redesign\shop\pages-browse.visual.spec.ts:12:7 › browse error @pages/shop-browse
    Error: page.goto: Test timeout of 30000ms exceeded.
      15 |     await page.locator(`[data-browse-ready="${state === 'error' ? 'failed' : state === 'loading' ? 'loading' : 'ready'}"]`).waitFor({ timeout: 30_000 });
    Error Context: design\screenshots\test-runs\pages-browse.visual-browse-empty-rd-shop-768\error-context.md
    Error: page.goto: Test timeout of 30000ms exceeded.
      15 |     await page.locator(`[data-browse-ready="${state === 'error' ? 'failed' : state === 'loading' ? 'loading' : 'ready'}"]`).waitFor({ timeout: 30_000 });
    Error Context: design\screenshots\test-runs\pages-browse.visual-browse-populated-rd-shop-390\error-context.md
  3) [rd-shop-768] › qa\tests\visual\redesign\shop\pages-browse.visual.spec.ts:12:7 › browse error @pages/shop-browse 
    Error: page.goto: Test timeout of 30000ms exceeded.
      15 |     await page.locator(`[data-browse-ready="${state === 'error' ? 'failed' : state === 'loading' ? 'loading' : 'ready'}"]`).waitFor({ timeout: 30_000 });
    Error Context: design\screenshots\test-runs\pages-browse.visual-browse-error-rd-shop-768\error-context.md
  4) [rd-shop-390] › qa\tests\visual\redesign\shop\pages-browse.visual.spec.ts:12:7 › browse error @pages/shop-browse 
    Error: page.goto: Test timeout of 30000ms exceeded.
      15 |     await page.locator(`[data-browse-ready="${state === 'error' ? 'failed' : state === 'loading' ? 'loading' : 'ready'}"]`).waitFor({ timeout: 30_000 });
    Error Context: design\screenshots\test-runs\pages-browse.visual-browse-error-rd-shop-390\error-context.md
    Error: page.goto: Test timeout of 30000ms exceeded.
      15 |     await page.locator(`[data-browse-ready="${state === 'error' ? 'failed' : state === 'loading' ? 'loading' : 'ready'}"]`).waitFor({ timeout: 30_000 });
    Error Context: design\screenshots\test-runs\pages-browse.visual-browse-empty-rd-shop-390\error-context.md
    Error: page.goto: net::ERR_ABORTED; maybe frame was detached?
      15 |     await page.locator(`[data-browse-ready="${state === 'error' ? 'failed' : state === 'loading' ? 'loading' : 'ready'}"]`).waitFor({ timeout: 30_000 });
    Error Context: design\screenshots\test-runs\pages-browse.visual-browse-populated-rd-shop-768\error-context.md
    Error: page.goto: Test timeout of 30000ms exceeded.
      15 |     await page.locator(`[data-browse-ready="${state === 'error' ? 'failed' : state === 'loading' ? 'loading' : 'ready'}"]`).waitFor({ timeout: 30_000 });
    Error Context: design\screenshots\test-runs\pages-browse.visual-browse-loading-rd-shop-390\error-context.md
    Error: page.goto: Test timeout of 30000ms exceeded.
    Error Context: design\screenshots\test-runs\pages-browse.visual-browse-filtered-empty-rd-shop-390\error-context.md
[10/15] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-browse.visual.spec.ts:12:7 › browse error @pages/shop-browse
  8 failed
    [rd-shop-390] › qa\tests\visual\redesign\shop\pages-browse.visual.spec.ts:12:7 › browse error @pages/shop-browse
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (803 s)
[452/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-empty-state-art.visual.spec.ts:9:5 › empty-state art harness @sprites/empty-state-art
[453/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:10:5 › icon set harness @sprites/icon-set
[454/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-icon-set.visual.spec.ts:17:5 › icon set copy cell states @sprites/icon-set
[455/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-mascot.visual.spec.ts:9:5 › mascot harness @sprites/mascot
[456/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\sprites-onboarding-art.visual.spec.ts:9:5 › onboarding art harness @sprites/onboarding-art
[457/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography
[458/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[459/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[460/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[461/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  2 flaky
    [visual-shop] › qa\tests\visual\shop-visual.spec.ts:87:7 › shop — demo history account routes › wallet 
    [visual-shop] › qa\tests\visual\shop-visual.spec.ts:91:7 › shop — demo history account routes › refunds/new 
  4 skipped
  453 passed (13.3m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (11 s)

npx tsc --noEmit -p . (5 s)
```

## PASS: 9 build

```
npx next build (58 s)
├ ○ /history                               11 kB         434 kB
├ ƒ /item/[id]                           9.73 kB         418 kB
├ ○ /listings                            3.42 kB         453 kB
├ ○ /profile                              8.3 kB         420 kB
├ ○ /refunds/new                         7.08 kB         405 kB
├ ○ /sell                                8.64 kB         449 kB
├ ○ /wallet                              8.47 kB         492 kB
├ ○ /wallet/cashout                        139 B         103 kB
└ ○ /wallet/top-up                         139 B         103 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.33 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
