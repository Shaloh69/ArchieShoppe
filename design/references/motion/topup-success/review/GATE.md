# Gate: motion/topup-success

2026-11-05T09:20:55.485Z, at . Verdict: **FAIL**

## PASS: 1 references

```
2 refs: ref-01-dribbble-procreator-transfer-success-frames.png, ref-02-dribbble-coinly-wallet-coins-frames.png
```

## PASS: 2 cited

```
client/shop/components/topup-success/topup-success.css
client/shop/components/topup-success/topup-success.tsx
client/shop/harness/motion/topup-success.tsx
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
npx playwright test qa/tests/works/shop/motion-topup-success.works.spec.ts --project=works-shop --reporter=line (15 s)
Running 3 tests using 1 worker
[1/3] [works-shop] › qa\tests\works\shop\motion-topup-success.works.spec.ts:36:7 › top-up success › waiting, then approved by an admin: the real amount and the real new balance
[2/3] [works-shop] › qa\tests\works\shop\motion-topup-success.works.spec.ts:73:7 › top-up success › rejected by an admin: calm, the amount, the balance unchanged
[3/3] [works-shop] › qa\tests\works\shop\motion-topup-success.works.spec.ts:89:7 › top-up success › reduced motion: the approved card has no animation
  3 passed (12.7s)
(node:9632) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/motion-topup-success.visual.spec.ts
run 1: PASS in 7 s (3 passed (4.9s))
run 2: PASS in 7 s (3 passed (5.0s))
run 3: PASS in 6 s (3 passed (4.6s))
```

## FAIL: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (230 s)
    [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography 
  3 skipped
  178 passed (3.8m)
(node:18456) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:24560) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:17292) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:26208) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:19216) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:16104) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## FAIL: 8 typecheck

```
npx tsc --noEmit -p . (0 s)

npx tsc --noEmit -p . (0 s)
```

## FAIL: 9 build

```
npx next build (0 s)
```
