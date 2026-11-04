# Gate: components/tutorial

2026-11-04T23:58:13.894Z, at 09de6ba + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
2 refs: ref-01-dribbble-onboarding-modal.png, ref-02-dribbble-progress-bar-modal.png
```

## PASS: 2 cited

```
client/shop/harness/registry.ts
client/shop/components/tutorial/tutorial.css
client/shop/components/tutorial/tutorial.tsx
client/shop/harness/components/tutorial.tsx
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
npx playwright test qa/tests/works/shop/components-tutorial.works.spec.ts --project=works-shop --reporter=line (102 s)
  4 passed (1.7m)
[WebServer] 2026-11-04 23:46:42.610 [SYS] Rate limiting DISABLED (dev only, RATE_LIMIT_DISABLED=1) — never possible in production
[WebServer] 2026-11-04 23:46:44.975 [SYS] Python AI server not reachable — will retry on first request.
[WebServer] (node:25144) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793836015315 is not specified and it doesn't parse as CommonJS.
[WebServer] Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
[WebServer] To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
[WebServer] (Use `node --trace-warnings ...` to show where the warning was created)
[WebServer] (node:21388) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/admin/hero.ts?id=1793836048867 is not specified and it doesn't parse as CommonJS.
[WebServer] Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
[WebServer] To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\admin\package.json.
[WebServer] (Use `node --trace-warnings ...` to show where the warning was created)
[WebServer] (node:25736) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/kiosk/hero.ts?id=1793836064212 is not specified and it doesn't parse as CommonJS.
[WebServer] Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
[WebServer] To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\kiosk\package.json.
[WebServer] (Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 6 stable (3 runs)

```
baselines: 6 files in design/baselines/redesign/shop/components-tutorial.visual.spec.ts
run 1: PASS in 48 s (3 passed (45.1s))
run 2: PASS in 44 s (3 passed (42.2s))
run 3: PASS in 41 s (3 passed (38.6s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-shop --project=rd-shop-390 --project=rd-shop-768 --project=rd-shop-1440 --update-snapshots=none --reporter=line --workers=2 --retries=1 (417 s)
  295 passed (6.9m)
[WebServer] 2026-11-04 23:50:37.195 [SYS] Rate limiting DISABLED (dev only, RATE_LIMIT_DISABLED=1) — never possible in production
[WebServer] 2026-11-04 23:50:39.358 [SYS] Python AI server not reachable — will retry on first request.
[WebServer] (node:21960) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/shop/hero.ts?id=1793836245075 is not specified and it doesn't parse as CommonJS.
[WebServer] Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
[WebServer] To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\shop\package.json.
[WebServer] (Use `node --trace-warnings ...` to show where the warning was created)
[WebServer] (node:23572) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/admin/hero.ts?id=1793836254831 is not specified and it doesn't parse as CommonJS.
[WebServer] Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
[WebServer] To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\admin\package.json.
[WebServer] (Use `node --trace-warnings ...` to show where the warning was created)
[WebServer] (node:25036) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/kiosk/hero.ts?id=1793836262311 is not specified and it doesn't parse as CommonJS.
[WebServer] Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
[WebServer] To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\kiosk\package.json.
[WebServer] (Use `node --trace-warnings ...` to show where the warning was created)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (10 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (32 s)
├ ○ /design-system                       4.11 kB         279 kB
├ ƒ /harness/[[...item]]                  122 kB         228 kB
├ ○ /history                               11 kB         435 kB
├ ƒ /item/[id]                           6.61 kB         418 kB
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
```
