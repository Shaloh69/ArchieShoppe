# Gate: motion/list-entrance

2026-11-05T05:27:55.319Z, at . Verdict: **FAIL**

## PASS: 1 references

```
2 refs: ref-01-dribbble-stagger-profile-frames.png, ref-02-dribbble-card-list-toggle-frames.png
```

## PASS: 2 cited

```
client/shop/components/stagger/stagger.css
client/shop/components/stagger/stagger.tsx
client/shop/harness/motion/list-entrance.tsx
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
npx playwright test qa/tests/works/shop/motion-list-entrance.works.spec.ts --project=works-shop --reporter=line (10 s)
Running 3 tests using 1 worker
[1/3] [works-shop] › qa\tests\works\shop\motion-list-entrance.works.spec.ts:31:7 › list entrance › enter, append, relayout against the real paged API
[2/3] [works-shop] › qa\tests\works\shop\motion-list-entrance.works.spec.ts:63:7 › list entrance › the fixed list of 12 staggers 0..315 ms and caps at the 8th
[3/3] [works-shop] › qa\tests\works\shop\motion-list-entrance.works.spec.ts:72:7 › list entrance › reduced motion: nothing animates
  3 passed (8.1s)
(node:26632) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/motion-list-entrance.visual.spec.ts
run 1: PASS in 7 s (3 passed (5.0s))
run 2: PASS in 6 s (3 passed (4.4s))
run 3: PASS in 6 s (3 passed (4.6s))
```

## FAIL: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (506 s)
(Use `node --trace-warnings ...` to show where the warning was created)
(node:30748) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:27488) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:29260) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:31780) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:27192) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:31060) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:24468) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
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
