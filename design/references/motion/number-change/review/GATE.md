# Gate: motion/number-change

2026-11-05T14:49:52.463Z, at 450f362 + uncommitted changes. Verdict: **FAIL**

## PASS: 1 references

```
2 refs: ref-01-dribbble-procreator-balance-roll-frames.png, ref-02-assistant-ui-number-roll-frames.png
```

## PASS: 2 cited

```
client/shop/components/rolling-number/rolling-number.css
client/shop/components/rolling-number/rolling-number.tsx
client/shop/harness/motion/number-change.tsx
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
npx playwright test qa/tests/works/shop/motion-number-change.works.spec.ts --project=works-shop --reporter=line (21 s)
Running 3 tests using 1 worker
[1/3] [works-shop] › qa\tests\works\shop\motion-number-change.works.spec.ts:40:7 › number change › the real balance rolls to the API value after an admin approval
[2/3] [works-shop] › qa\tests\works\shop\motion-number-change.works.spec.ts:71:7 › number change › only changed columns roll; a wider number slides its new column in
[works-shop] › qa\tests\works\shop\motion-number-change.works.spec.ts:71:7 › number change › only changed columns roll; a wider number slides its new column in
number-change mid-roll {"duration":320,"at":1.0994972222222221}
[3/3] [works-shop] › qa\tests\works\shop\motion-number-change.works.spec.ts:116:7 › number change › reduced motion: the value changes with no transition
  3 passed (19.0s)
(node:3832) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/motion-number-change.visual.spec.ts
run 1: PASS in 8 s (3 passed (6.6s))
run 2: PASS in 8 s (3 passed (5.8s))
run 3: PASS in 8 s (3 passed (6.2s))
```

## FAIL: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (1593 s)
(Use `node --trace-warnings ...` to show where the warning was created)
(node:30368) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:33508) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:16276) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:22804) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:31696) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:33628) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:7464) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (13 s)

npx tsc --noEmit -p . (5 s)
```

## PASS: 9 build

```
npx next build (65 s)
├ ○ /listings                            3.42 kB         453 kB
├ ○ /profile                              8.3 kB         420 kB
├ ○ /refunds/new                         7.08 kB         405 kB
├ ○ /sell                                8.64 kB         449 kB
└ ○ /wallet                              8.47 kB         492 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.33 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:20988) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793890150936 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
