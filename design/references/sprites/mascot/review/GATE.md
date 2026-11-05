# Gate: sprites/mascot

2026-11-05T01:48:40.473Z, at 18aa96c + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
3 refs: ref-01-dribbble-chatbot-feelings.png, ref-02-dribbble-scratch-labs.png, ref-03-dribbble-chatbot-feelings-frames.png
```

## PASS: 2 cited

```
client/shop/harness/registry.ts
client/shop/components/mascot/mascot.css
client/shop/components/mascot/mascot.tsx
client/shop/harness/sprites/mascot.tsx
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
npx playwright test qa/tests/works/shop/sprites-mascot.works.spec.ts --project=works-shop --reporter=line (16 s)
Running 5 tests using 1 worker
[1/5] [works-shop] › qa\tests\works\shop\sprites-mascot.works.spec.ts:47:7 › mascot › every pose draws its own parts
[2/5] [works-shop] › qa\tests\works\shop\sprites-mascot.works.spec.ts:72:7 › mascot › switching pose swaps the drawing; one-shots finish once per play and Replay plays again
[3/5] [works-shop] › qa\tests\works\shop\sprites-mascot.works.spec.ts:102:7 › mascot › idle breathes and blinks; reduced motion stops everything and reports done at once
[4/5] [works-shop] › qa\tests\works\shop\sprites-mascot.works.spec.ts:115:7 › mascot › decorative by default; labelled it is an image with its name
[5/5] [works-shop] › qa\tests\works\shop\sprites-mascot.works.spec.ts:127:7 › mascot › each size is its token, still and moving
  5 passed (14.3s)
(node:21752) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/sprites-mascot.visual.spec.ts
run 1: PASS in 6 s (3 passed (4.5s))
run 2: PASS in 6 s (3 passed (4.7s))
run 3: PASS in 6 s (3 passed (4.6s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (412 s)
(Use `node --trace-warnings ...` to show where the warning was created)
(node:12512) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:22604) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:11684) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:28548) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:24320) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:23244) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:29348) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (9 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (54 s)
├ ○ /listings                            3.44 kB         453 kB
├ ○ /profile                             5.27 kB         420 kB
├ ○ /refunds/new                         8.13 kB         406 kB
├ ○ /sell                                8.64 kB         450 kB
└ ○ /wallet                              8.46 kB         493 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.18 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:25636) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793843285885 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
