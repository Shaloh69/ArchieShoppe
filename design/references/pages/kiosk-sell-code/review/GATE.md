# Gate: pages/kiosk-sell-code

2026-11-11T15:42:15.501Z, at 63e34a4 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/kiosk/app/(rebuilt)/sell/code/page.tsx
client/kiosk/components/sell-code/sell-code-screen.tsx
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
npx playwright test qa/tests/works/kiosk/pages-sell-code.works.spec.ts --project=works-kiosk --reporter=line (48 s)
Running 6 tests using 1 worker
[1/6] [works-kiosk] › qa\tests\works\kiosk\pages-sell-code.works.spec.ts:32:5 › an approved listing: its item, locker and days on screen, then /sell/slot with the DB item; nothing opened
[2/6] [works-kiosk] › qa\tests\works\kiosk\pages-sell-code.works.spec.ts:60:5 › a wrong code: the reason in words, the boxes clear, typing clears the reason
[3/6] [works-kiosk] › qa\tests\works\kiosk\pages-sell-code.works.spec.ts:75:5 › a USB keyboard types the code and Enter checks it
[4/6] [works-kiosk] › qa\tests\works\kiosk\pages-sell-code.works.spec.ts:87:5 › the ways out, and the API down
[5/6] [works-kiosk] › qa\tests\works\kiosk\pages-sell-code.works.spec.ts:103:5 › /sell redirects to /sell/code
[6/6] [works-kiosk] › qa\tests\works\kiosk\pages-sell-code.works.spec.ts:110:5 › a listing whose rental ended with the item inside: the screen says collect, /sell/slot is a collection, Open frees the locker
  6 passed (37.1s)
```

## PASS: 6 stable (3 runs)

```
baselines: 12 files in design/baselines/redesign/kiosk/pages-sell-code.visual.spec.ts
run 1: PASS in 18 s (6 passed (15.8s))
run 2: PASS in 18 s (6 passed (15.6s))
run 3: PASS in 19 s (6 passed (16.6s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-kiosk --project=rd-kiosk-1080 --update-snapshots=none --reporter=line --workers=1 --retries=1 (327 s)
[71/84] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:71:5 › buy accepted @pages/kiosk-buy
[72/84] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-sell-code.visual.spec.ts:38:5 › sell-code empty @pages/kiosk-sell-code
[73/84] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-sell-code.visual.spec.ts:43:5 › sell-code typed @pages/kiosk-sell-code
[74/84] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-sell-code.visual.spec.ts:49:5 › sell-code checking @pages/kiosk-sell-code
[75/84] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-sell-code.visual.spec.ts:58:5 › sell-code refused @pages/kiosk-sell-code
[76/84] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-sell-code.visual.spec.ts:68:5 › sell-code accepted @pages/kiosk-sell-code
[77/84] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-sell-code.visual.spec.ts:78:5 › sell-code collect @pages/kiosk-sell-code
[78/84] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle populated @pages/kiosk-welcome
[79/84] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle empty @pages/kiosk-welcome
[80/84] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle error @pages/kiosk-welcome
[81/84] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle loading @pages/kiosk-welcome
[82/84] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:26:5 › welcome choose populated @pages/kiosk-welcome
[83/84] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\sprites-attract-art.visual.spec.ts:8:5 › attract art harness @sprites/attract-art
[84/84] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\sprites-instruction-art.visual.spec.ts:8:5 › instruction art harness @sprites/instruction-art
  84 passed (5.4m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (38 s)

npx tsc --noEmit -p . (10 s)
```

## PASS: 9 build

```
npx next build (65 s)
├ ○ /sell                                  142 B         103 kB
├ ○ /sell/code                           1.11 kB         152 kB
├ ○ /sell/place                            854 B         393 kB
├ ○ /sell/slot                           1.07 kB         393 kB
└ ○ /welcome                             6.49 kB         166 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.26 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:8432) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///C:/UniThrift/dev/client/kiosk/hero.ts?id=1794411695703 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to C:\UniThrift\dev\client\kiosk\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
