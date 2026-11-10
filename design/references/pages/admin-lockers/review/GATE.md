# Gate: pages/admin-lockers

2026-11-10T20:08:33.210Z, at 549d27c + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/admin/app/(workspace)/lockers/loading.tsx
client/admin/app/(workspace)/lockers/page.tsx
client/admin/components/lockers-admin/lockers-admin.css
client/admin/components/lockers-admin/lockers-admin.tsx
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
npx playwright test qa/tests/works/admin/pages-lockers.works.spec.ts --project=works-admin --reporter=line (36 s)
Running 5 tests using 1 worker
[1/5] [works-admin] › qa\tests\works\admin\pages-lockers.works.spec.ts:52:5 › pick a locker, test its camera (frame + last test), assign a camera and set it back to Auto
[2/5] [works-admin] › qa\tests\works\admin\pages-lockers.works.spec.ts:105:5 › camera service offline: the health row says so and a test shows the reason
[3/5] [works-admin] › qa\tests\works\admin\pages-lockers.works.spec.ts:113:5 › emergency unlock waits for the confirm, then the locker is EMPTY with an ADMIN opening; out of service and back
[4/5] [works-admin] › qa\tests\works\admin\pages-lockers.works.spec.ts:158:5 › keyboard: the cards, then the panel controls in reading order
[5/5] [works-admin] › qa\tests\works\admin\pages-lockers.works.spec.ts:164:5 › without an admin session the page is not reachable
  5 passed (33.3s)
```

## PASS: 6 stable (3 runs)

```
baselines: 66 files in design/baselines/redesign/admin/pages-lockers.visual.spec.ts
run 1: PASS in 171 s (33 passed (2.8m))
run 2: PASS in 171 s (33 passed (2.8m))
run 3: PASS in 169 s (33 passed (2.8m))
```

## PASS: 7 suite

```
shared batch run at 549d27ca (suite-admin-549d27ca.json):
npx playwright test --project=visual-admin --update-snapshots=none --reporter=line --workers=1 --retries=1 (2394 s)
      49 |   await page.goto(`/subscriptions${query}`, { waitUntil: 'load', timeout: 60_000 });
    > 50 |   await page.locator(`[data-subscriptions="${state}"]`).waitFor({ timeout: 30_000 });
         |                                                         ^
      51 | }
      52 |
      53 | for (const [name, query, respond, state] of [
        at openWith (C:\UniThrift\dev\qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:50:57)
        at C:\UniThrift\dev\qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:62:5
    attachment #1: screenshot (image/png) ──────────────────────────────────────────────────────────
    design\screenshots\test-runs\pages-subscriptions.visual-subscriptions-empty-rd-admin-1440\test-failed-1.png
    ────────────────────────────────────────────────────────────────────────────────────────────────
    Error Context: design\screenshots\test-runs\pages-subscriptions.visual-subscriptions-empty-rd-admin-1440\error-context.md
  1 flaky
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-subscriptions.visual.spec.ts:61:7 › subscriptions: empty @pages/admin-subscriptions 
  331 passed (39.9m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (22 s)

npx tsc --noEmit -p . (8 s)
```

## PASS: 9 build

```
npx next build (72 s)
├ ○ /subscriptions                       6.23 kB         166 kB
├ ○ /top-ups                             4.73 kB         462 kB
├ ○ /transactions                        8.78 kB         465 kB
├ ○ /users                               10.6 kB         416 kB
└ ○ /verification                        5.11 kB         164 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.35 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:9876) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///C:/UniThrift/dev/client/admin/hero.ts?id=1794341269807 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to C:\UniThrift\dev\client\admin\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
