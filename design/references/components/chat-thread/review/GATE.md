# Gate: components/chat-thread

2026-11-08T10:32:52.935Z, at 50c77d9 + uncommitted changes. Verdict: **FAIL**

## PASS: 1 references

```
2 refs: ref-01-jetchat.png, ref-02-chatwoot-inbox.png
```

## PASS: 2 cited

```
client/shop/components/chat-thread/chat-thread.css
client/shop/components/chat-thread/chat-thread.tsx
client/shop/harness/components/chat-thread.tsx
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
npx playwright test qa/tests/works/shop/components-chat-thread.works.spec.ts --project=works-shop --reporter=line (12 s)
Running 2 tests using 1 worker
[1/2] [works-shop] › qa\tests\works\shop\components-chat-thread.works.spec.ts:27:5 › send, the empty guard and the code warning
[2/2] [works-shop] › qa\tests\works\shop\components-chat-thread.works.spec.ts:64:5 › live delivery, report and block
  2 passed (9.8s)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/components-chat-thread.visual.spec.ts
run 1: PASS in 8 s (3 passed (6.8s))
run 2: PASS in 6 s (3 passed (4.6s))
run 3: PASS in 6 s (3 passed (4.6s))
```

## FAIL: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (1284 s)
[685/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery
[686/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-palette.visual.spec.ts:9:5 › palette harness @theming/palette
[687/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-spacing-radius-shadow.visual.spec.ts:9:5 › spacing-radius-shadow harness @theming/spacing-radius-shadow
[688/681] [rd-shop-1440] › qa\tests\visual\redesign\shop\theming-typography.visual.spec.ts:9:5 › typography harness @theming/typography
  3 failed
    [rd-shop-390] › qa\tests\visual\redesign\shop\pages-messages.visual.spec.ts:104:7 › messages open @pages/shop-messages 
    [rd-shop-768] › qa\tests\visual\redesign\shop\pages-messages.visual.spec.ts:104:7 › messages open @pages/shop-messages 
    [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-messages.visual.spec.ts:104:7 › messages open @pages/shop-messages 
  4 flaky
    [rd-shop-768] › qa\tests\visual\redesign\shop\pages-refunds-new.visual.spec.ts:58:5 › refund ready @pages/shop-refunds-new 
    [rd-shop-768] › qa\tests\visual\redesign\shop\pages-refunds-new.visual.spec.ts:66:5 › refund field error @pages/shop-refunds-new 
    [rd-shop-768] › qa\tests\visual\redesign\shop\theming-iconography.visual.spec.ts:10:5 › iconography harness @theming/iconography 
    [rd-shop-768] › qa\tests\visual\redesign\shop\theming-imagery.visual.spec.ts:11:5 › imagery harness @theming/imagery 
  4 skipped
  670 passed (21.4m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (19 s)

npx tsc --noEmit -p . (8 s)
```

## PASS: 9 build

```
npx next build (106 s)
├ ○ /refunds/new                         4.95 kB         179 kB
├ ○ /sell                                5.19 kB         185 kB
├ ○ /wallet                              1.81 kB         192 kB
├ ○ /wallet/cashout                        139 B         103 kB
└ ○ /wallet/top-up                         139 B         103 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.38 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:29740) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1794133899470 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
