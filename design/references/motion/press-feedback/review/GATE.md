# Gate: motion/press-feedback

2026-11-05T14:21:08.304Z, at 3a6d393 + uncommitted changes. Verdict: **FAIL**

## FAIL: 1 references

```
reuses elements/button, which has no passing review/GATE.md
reuses elements/chip-badge, which has no passing review/GATE.md
reuses elements/checkbox-radio-switch, which has no passing review/GATE.md
reuses components/tabs-segmented, which has no passing review/GATE.md
reuses components/item-card, which has no passing review/GATE.md
```

## PASS: 2 cited

```
client/shop/harness/motion/press-feedback.tsx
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
npx playwright test qa/tests/works/shop/motion-press-feedback.works.spec.ts --project=works-shop --reporter=line (14 s)
Running 3 tests using 1 worker
[1/3] [works-shop] › qa\tests\works\shop\motion-press-feedback.works.spec.ts:53:7 › press feedback › hover and press change every control; every transition is 80-200 ms
[2/3] [works-shop] › qa\tests\works\shop\motion-press-feedback.works.spec.ts:78:7 › press feedback › Tab draws the focus ring; a mouse press does not
[3/3] [works-shop] › qa\tests\works\shop\motion-press-feedback.works.spec.ts:110:7 › press feedback › reduced motion: transitions collapse, hover still changes
  3 passed (12.0s)
(node:8612) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 6 stable (3 runs)

```
baselines: 42 files in design/baselines/redesign/shop/motion-press-feedback.visual.spec.ts
run 1: PASS in 18 s (12 passed (16.2s))
run 2: PASS in 26 s (12 passed (24.6s))
run 3: PASS in 17 s (12 passed (14.0s))
```

## FAIL: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (780 s)
(Use `node --trace-warnings ...` to show where the warning was created)
(node:29644) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:27868) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:22720) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:26784) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:3120) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:27132) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:27048) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (13 s)

npx tsc --noEmit -p . (5 s)
```

## PASS: 9 build

```
npx next build (73 s)
├ ○ /listings                            3.42 kB         453 kB
├ ○ /profile                              8.3 kB         420 kB
├ ○ /refunds/new                         7.08 kB         405 kB
├ ○ /sell                                8.64 kB         449 kB
└ ○ /wallet                              8.47 kB         492 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.32 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:3828) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793888420043 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
