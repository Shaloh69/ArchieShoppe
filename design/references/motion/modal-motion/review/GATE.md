# Gate: motion/modal-motion

2026-11-05T14:05:20.835Z, at 0234651 + uncommitted changes. Verdict: **FAIL**

## PASS: 1 references

```
2 refs: ref-01-m2-fade-pattern-dialog-frames.png, ref-02-m2-modal-bottom-sheet-frames.png
```

## PASS: 2 cited

```
client/shop/components/modal/modal.css
client/shop/components/modal/modal.tsx
client/shop/harness/motion/modal-motion.tsx
client/shop/harness/registry.ts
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
npx playwright test qa/tests/works/shop/motion-modal-motion.works.spec.ts --project=works-shop --reporter=line (14 s)
Running 4 tests using 1 worker
[1/4] [works-shop] › qa\tests\works\shop\motion-modal-motion.works.spec.ts:34:7 › modal motion › a dialog leaves the way it came, then closes and gives focus back
[2/4] [works-shop] › qa\tests\works\shop\motion-modal-motion.works.spec.ts:50:7 › modal motion › Escape leaves the same way; reopening during the exit keeps it open
[3/4] [works-shop] › qa\tests\works\shop\motion-modal-motion.works.spec.ts:73:7 › modal motion › on a phone the form sheet slides back down
[4/4] [works-shop] › qa\tests\works\shop\motion-modal-motion.works.spec.ts:86:7 › modal motion › reduced motion: closes at once, focus still returns
  4 passed (11.7s)
(node:27276) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/motion-modal-motion.visual.spec.ts
run 1: PASS in 10 s (3 passed (7.9s))
run 2: PASS in 12 s (3 passed (8.0s))
run 3: PASS in 10 s (3 passed (7.3s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (893 s)
(Use `node --trace-warnings ...` to show where the warning was created)
(node:6448) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:26660) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:12920) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:26552) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:4620) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:27588) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:29432) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## FAIL: 8 typecheck

```
npx tsc --noEmit -p . (16 s)
.next-3100/types/validator.ts(51,39): error TS2307: Cannot find module '../../app/(main)/browse/page.js' or its corresponding type declarations.
.next-gate/types/app/(main)/browse/page.ts(2,24): error TS2307: Cannot find module '../../../../../app/(main)/browse/page.js' or its corresponding type declarations.
.next-gate/types/app/(main)/browse/page.ts(5,29): error TS2307: Cannot find module '../../../../../app/(main)/browse/page.js' or its corresponding type declarations.
.next-gate/types/validator.ts(51,39): error TS2307: Cannot find module '../../app/(main)/browse/page.js' or its corresponding type declarations.
.next/types/app/(main)/browse/page.ts(2,24): error TS2307: Cannot find module '../../../../../app/(main)/browse/page.js' or its corresponding type declarations.
.next/types/app/(main)/browse/page.ts(5,29): error TS2307: Cannot find module '../../../../../app/(main)/browse/page.js' or its corresponding type declarations.
npx tsc --noEmit -p . (4 s)
```

## FAIL: 9 build

```
npx next build (80 s)
(node:24076) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793887485663 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
Failed to compile.
.next-3100/types/validator.ts:51:39
Type error: Cannot find module '../../app/(main)/browse/page.js' or its corresponding type declarations.
[0m [90m 49 |[39m {
 [90m 50 |[39m   type __IsExpected[33m<[39m[33mSpecific[39m [36mextends[39m [33mAppPageConfig[39m[33m<[39m[32m"/browse"[39m[33m>>[39m [33m=[39m [33mSpecific[39m
[31m[1m>[22m[39m[90m 51 |[39m   [36mconst[39m handler [33m=[39m {} [36mas[39m [36mtypeof[39m [36mimport[39m([32m"../../app/(main)/browse/page.js"[39m)
 [90m    |[39m                                       [31m[1m^[22m[39m
 [90m 52 |[39m   type __Check [33m=[39m __IsExpected[33m<[39m[36mtypeof[39m handler[33m>[39m
 [90m 53 |[39m   [90m// @ts-ignore[39m
 [90m 54 |[39m   type __Unused [33m=[39m __Check[0m
Next.js build worker exited with code: 1 and signal: null
```
