# Gate: pages/kiosk-buy-item-id

2026-11-10T06:24:22.177Z, at c55a834 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/kiosk/app/(rebuilt)/buy/item/[id]/page.tsx
client/kiosk/components/buy-item/buy-item-screen.tsx
client/kiosk/components/buy-item/buy-item.css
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
npx playwright test qa/tests/works/kiosk/pages-buy-item-id.works.spec.ts --project=works-kiosk --reporter=line (26 s)
Running 7 tests using 1 worker
[1/7] [works-kiosk] › qa\tests\works\kiosk\pages-buy-item-id.works.spec.ts:27:5 › signed out: sign in first
[2/7] [works-kiosk] › qa\tests\works\kiosk\pages-buy-item-id.works.spec.ts:32:5 › the facts are the API's, the rows add up, and the wallet before and after is the buyer's
[3/7] [works-kiosk] › qa\tests\works\kiosk\pages-buy-item-id.works.spec.ts:54:5 › a wallet that covers it: Buy goes to confirm for this item
[4/7] [works-kiosk] › qa\tests\works\kiosk\pages-buy-item-id.works.spec.ts:65:5 › a short wallet: Buy is disabled and the shortfall is stated
[5/7] [works-kiosk] › qa\tests\works\kiosk\pages-buy-item-id.works.spec.ts:77:5 › no longer for sale: said so, and Back to all items goes to the list
[6/7] [works-kiosk] › qa\tests\works\kiosk\pages-buy-item-id.works.spec.ts:89:5 › the item failing to load: the error, and Try again recovers
[7/7] [works-kiosk] › qa\tests\works\kiosk\pages-buy-item-id.works.spec.ts:101:5 › E11.3: the gallery shows the listing photos in order, and its video plays
  7 passed (23.9s)
```

## PASS: 6 stable (3 runs)

```
baselines: 12 files in design/baselines/redesign/kiosk/pages-buy-item-id.visual.spec.ts
run 1: PASS in 9 s (6 passed (7.6s))
run 2: PASS in 9 s (6 passed (7.1s))
run 3: PASS in 9 s (6 passed (7.1s))
```

## PASS: 7 suite

```
shared batch run at c55a8343 (suite-kiosk-c55a8343.json):
npx playwright test --project=visual-kiosk --update-snapshots=none --reporter=line --workers=3 --retries=1 (104 s)
Running 83 tests using 3 workers
  83 passed (1.7m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (11 s)

npx tsc --noEmit -p . (5 s)
```

## PASS: 9 build

```
npx next build (37 s)
├ ○ /sell                                  142 B         103 kB
├ ○ /sell/code                           1.04 kB         152 kB
├ ○ /sell/place                            853 B         393 kB
├ ○ /sell/slot                             976 B         393 kB
└ ○ /welcome                             6.48 kB         166 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.26 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:12708) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/kiosk/hero.ts?id=1794291838220 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\kiosk\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
