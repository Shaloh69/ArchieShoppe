# Gate: components/camera-capture

2026-11-07T20:15:08.754Z, at f6f5a55 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-material-barcode-frame.png, ref-02-material-live-camera.png
```

## PASS: 2 cited

```
client/kiosk/components/camera-capture/camera-capture.css
client/kiosk/components/camera-capture/camera-capture.tsx
client/kiosk/harness/components/camera-capture.tsx
client/kiosk/harness/registry.ts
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
npx playwright test qa/tests/works/kiosk/components-camera-capture.works.spec.ts --project=works-kiosk --reporter=line (29 s)
[admin]  GET / 200 in 4293ms
Running 4 tests using 1 worker
[1/4] [works-kiosk] › qa\tests\works\kiosk\components-camera-capture.works.spec.ts:22:7 › camera capture with a fake camera › Take photo uploads one frame for the slot's listing
[2/4] [works-kiosk] › qa\tests\works\kiosk\components-camera-capture.works.spec.ts:33:7 › camera capture with a fake camera › a code that is not this locker is refused and nothing is saved
[3/4] [works-kiosk] › qa\tests\works\kiosk\components-camera-capture.works.spec.ts:84:7 › camera capture without a browser camera (insecure origin) › the locker camera takes the photo: Take photo records a capture for the listing
[4/4] [works-kiosk] › qa\tests\works\kiosk\components-camera-capture.works.spec.ts:102:7 › camera capture without a browser camera (insecure origin) › locker camera offline too: unavailable, and "Continue without a photo" finishes without one
  4 passed (27.8s)
[shop] (node:24436) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1794082264471 is not specified and it doesn't parse as CommonJS.
[shop] Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
[shop] To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
[shop] (Use `node --trace-warnings ...` to show where the warning was created)
[admin] (node:12740) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/admin/hero.ts?id=1794082271982 is not specified and it doesn't parse as CommonJS.
[admin] Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
[admin] To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\admin\package.json.
[admin] (Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 6 stable (3 runs)

```
baselines: 12 files in design/baselines/redesign/kiosk/components-camera-capture.visual.spec.ts
run 1: PASS in 22 s (6 passed (20.6s))
run 2: PASS in 22 s (6 passed (20.9s))
run 3: PASS in 22 s (6 passed (20.3s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-kiosk --project=rd-kiosk-1080 --update-snapshots=none --reporter=line --workers=2 --retries=1 (121 s)
[77/82] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle empty @pages/kiosk-welcome
[78/82] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle error @pages/kiosk-welcome
[79/82] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle loading @pages/kiosk-welcome
[80/82] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:26:5 › welcome choose populated @pages/kiosk-welcome
[81/82] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\sprites-attract-art.visual.spec.ts:8:5 › attract art harness @sprites/attract-art
[82/82] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\sprites-instruction-art.visual.spec.ts:8:5 › instruction art harness @sprites/instruction-art
  82 passed (2.0m)
[shop] (node:18932) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1794082360104 is not specified and it doesn't parse as CommonJS.
[shop] Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
[shop] To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
[shop] (Use `node --trace-warnings ...` to show where the warning was created)
[admin] (node:18676) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/admin/hero.ts?id=1794082367662 is not specified and it doesn't parse as CommonJS.
[admin] Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
[admin] To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\admin\package.json.
[admin] (Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (4 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (26 s)
├ ○ /buy/login                             277 B         164 kB
├ ○ /buy/success                         3.18 kB         167 kB
├ ƒ /harness/[[...item]]                 14.1 kB         369 kB
├ ○ /return                              2.66 kB         395 kB
├ ○ /sell                                  142 B         103 kB
├ ○ /sell/code                           1.04 kB         152 kB
├ ○ /sell/place                            853 B         393 kB
├ ○ /sell/slot                             976 B         393 kB
└ ○ /welcome                             6.47 kB         166 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.25 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
