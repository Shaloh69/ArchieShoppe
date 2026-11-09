# Gate: pages/shop-refunds-new

2026-11-09T21:34:49.391Z, at 7e83826 + uncommitted changes. Verdict: **FAIL**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/shop/app/(rebuilt)/refunds/new/page.tsx
client/shop/components/shop-refunds-new/shop-refunds-new.css
client/shop/components/shop-refunds-new/shop-refunds-new.tsx
client/shop/harness/pages/shop-refunds-new.tsx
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
npx playwright test qa/tests/works/shop/pages-refunds-new.works.spec.ts --project=works-shop --reporter=line (40 s)
Running 6 tests using 1 worker
[1/6] [works-shop] › qa\tests\works\shop\pages-refunds-new.works.spec.ts:17:7 › refund request › signed out shows the log-in gate
[2/6] [works-shop] › qa\tests\works\shop\pages-refunds-new.works.spec.ts:22:7 › refund request › no order chosen
[3/6] [works-shop] › qa\tests\works\shop\pages-refunds-new.works.spec.ts:28:7 › refund request › someone else's order is not found
[4/6] [works-shop] › qa\tests\works\shop\pages-refunds-new.works.spec.ts:39:7 › refund request › a short reason is refused with nothing sent
[5/6] [works-shop] › qa\tests\works\shop\pages-refunds-new.works.spec.ts:55:7 › refund request › a valid request creates the refund and the page shows the API amount; asking again is not offered
[6/6] [works-shop] › qa\tests\works\shop\pages-refunds-new.works.spec.ts:80:7 › refund request › a request with a kind, a photo and a video: all stored, and both order cards show the reason
  6 passed (38.4s)
```

## PASS: 6 stable (3 runs)

```
baselines: 42 files in design/baselines/redesign/shop/pages-refunds-new.visual.spec.ts
run 1: PASS in 38 s (21 passed (36.4s))
run 2: PASS in 45 s (21 passed (42.7s))
run 3: PASS in 42 s (21 passed (40.2s))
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
npx tsc --noEmit -p . (13 s)
components/shop-listings/edit-listing.tsx(37,26): error TS2339: Property 'edit' does not exist on type '{ browse: (params?: Record<string, string> | undefined) => Promise<{ total: number; items: ApiItem[]; }>; getById: (id: string) => Promise<{ item: ApiItem; }>; ... 5 more ...; adminAll: (params?: Record<...> | undefined) => Promise<...>; }'.
npx tsc --noEmit -p . (6 s)
```

## FAIL: 9 build

```
npx next build (39 s)
(node:22188) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1794260068363 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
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
