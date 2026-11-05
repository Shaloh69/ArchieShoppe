# Gate: motion/number-change

2026-11-05T17:26:22.722Z, at c9a921c + uncommitted changes. Verdict: **PASS**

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
npx playwright test qa/tests/works/shop/motion-number-change.works.spec.ts --project=works-shop --reporter=line (28 s)
[2/3] [works-shop] › qa\tests\works\shop\motion-number-change.works.spec.ts:71:7 › number change › only changed columns roll; a wider number slides its new column in
[WebServer]  GET /auth/login 200 in 193ms
[WebServer]  GET /browse 200 in 99ms
[WebServer]  GET /harness/motion/number-change?live=wallet 200 in 197ms
[works-shop] › qa\tests\works\shop\motion-number-change.works.spec.ts:71:7 › number change › only changed columns roll; a wider number slides its new column in
number-change mid-roll {"duration":320,"at":1.0994972222222221}
[3/3] [works-shop] › qa\tests\works\shop\motion-number-change.works.spec.ts:116:7 › number change › reduced motion: the value changes with no transition
[WebServer]  GET /auth/login 200 in 161ms
[WebServer]  GET /browse 200 in 91ms
[WebServer]  GET /harness/motion/number-change?live=wallet 200 in 169ms
  3 passed (26.7s)
[WebServer] (node:24032) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793898843490 is not specified and it doesn't parse as CommonJS.
[WebServer] Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
[WebServer] To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
[WebServer] (Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/motion-number-change.visual.spec.ts
run 1: PASS in 15 s (3 passed (13.8s))
run 2: PASS in 16 s (3 passed (14.1s))
run 3: PASS in 15 s (3 passed (13.7s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (618 s)
[WebServer]  GET /harness/theming/imagery 200 in 356ms
[458/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[WebServer]  GET /harness/theming/palette 200 in 597ms
[459/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[WebServer]  GET /harness/theming/spacing-radius-shadow 200 in 347ms
[460/459] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
[WebServer]  GET /harness/theming/typography 200 in 283ms
  1 flaky
    [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-auth-login.visual.spec.ts:22:5 › login field errors @pages/shop-auth-login 
  4 skipped
  454 passed (10.3m)
[WebServer] (node:27196) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793898915009 is not specified and it doesn't parse as CommonJS.
[WebServer] Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
[WebServer] To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
[WebServer] (Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (11 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (41 s)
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
