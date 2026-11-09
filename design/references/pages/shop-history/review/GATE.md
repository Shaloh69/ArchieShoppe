# Gate: pages/shop-history

2026-11-09T21:39:55.738Z, at 7e83826 + uncommitted changes. Verdict: **FAIL**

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
npx playwright test qa/tests/works/shop/pages-history.works.spec.ts --project=works-shop --reporter=line (36 s)
Running 6 tests using 1 worker
[1/6] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:17:7 › orders › signed out shows the log-in gate
[2/6] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:22:7 › orders › a buyer with no orders sees the empty state
[3/6] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:29:7 › orders › a purchase shows its status and the API's pickup code; Request a refund goes to the form
[4/6] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:44:7 › orders › the seller sees it under Sales and never the buyer's code
[5/6] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:56:7 › orders › the tab is the URL
[6/6] [works-shop] › qa\tests\works\shop\pages-history.works.spec.ts:66:7 › orders › E1.4: where a return stands, for the buyer and the seller, from the real API
  6 passed (33.9s)
```

## PASS: 6 stable (3 runs)

```
baselines: 48 files in design/baselines/redesign/shop/pages-history.visual.spec.ts
run 1: PASS in 45 s (24 passed (42.7s))
run 2: PASS in 54 s (24 passed (50.9s))
run 3: PASS in 52 s (24 passed (49.0s))
```

## FAIL: 7 suite

```
shared batch run at 7e83826e (suite-shop-7e83826e.json):
npx playwright test --project=visual-shop --update-snapshots=none --reporter=line --workers=3 --retries=1 (760 s)
         |                                      ^
      79 |   await page.locator('[data-sell-next]').click();
      80 |   await page.getByRole('alert').first().waitFor();
      81 |   await snap(page, 'shop-sell-field-errors');
        at D:\Projects-Shem\Thesis\2026\ArchieShoppe\qa\tests\visual\redesign\shop\pages-sell.visual.spec.ts:78:38
    attachment #1: screenshot (image/png) ──────────────────────────────────────────────────────────
    design\screenshots\test-runs\pages-sell.visual-sell-field-errors-rd-shop-768\test-failed-1.png
    ────────────────────────────────────────────────────────────────────────────────────────────────
    Error Context: design\screenshots\test-runs\pages-sell.visual-sell-field-errors-rd-shop-768\error-context.md
  1 failed
    [visual-shop] › qa\tests\visual\shop-visual.spec.ts:98:7 › shop — demo history account routes › history 
  1 flaky
    [rd-shop-768] › qa\tests\visual\redesign\shop\pages-sell.visual.spec.ts:76:5 › sell field errors @pages/shop-sell 
  4 skipped
  678 passed (12.6m)
```

## FAIL: 8 typecheck

```
npx tsc --noEmit -p . (10 s)
components/shop-listings/edit-listing.tsx(37,26): error TS2339: Property 'edit' does not exist on type '{ browse: (params?: Record<string, string> | undefined) => Promise<{ total: number; items: ApiItem[]; }>; getById: (id: string) => Promise<{ item: ApiItem; }>; ... 5 more ...; adminAll: (params?: Record<...> | undefined) => Promise<...>; }'.
npx tsc --noEmit -p . (5 s)
```

## FAIL: 9 build

```
npx next build (30 s)
   Creating an optimized production build ...
 ✓ Compiled successfully in 11.0s
   Skipping linting
   Checking validity of types ...
Failed to compile.
./components/shop-listings/edit-listing.tsx:37:26
Type error: Property 'edit' does not exist on type '{ browse: (params?: Record<string, string> | undefined) => Promise<{ total: number; items: ApiItem[]; }>; getById: (id: string) => Promise<{ item: ApiItem; }>; ... 5 more ...; adminAll: (params?: Record<...> | undefined) => Promise<...>; }'.
[0m [90m 35 |[39m         [36mif[39m ([33mObject[39m[33m.[39mkeys(errors)[33m.[39mlength) [36mthrow[39m [36mnew[39m [33mFormError[39m(errors)[33m;[39m
 [90m 36 |[39m         [36mtry[39m {
[31m[1m>[22m[39m[90m 37 |[39m           [36mawait[39m itemsApi[33m.[39medit(item[33m.[39mid[33m,[39m {
 [90m    |[39m                          [31m[1m^[22m[39m
 [90m 38 |[39m             title[33m,[39m
 [90m 39 |[39m             description[33m,[39m
 [90m 40 |[39m             price[33m:[39m [33mMath[39m[33m.[39mround(price [33m*[39m [35m100[39m) [33m/[39m [35m100[39m[33m,[39m[0m
Next.js build worker exited with code: 1 and signal: null
```
