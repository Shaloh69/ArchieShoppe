# Gate: pages/admin-problem-reports

2026-11-12T15:53:57.472Z, at 5a626b10 + uncommitted changes. Verdict: **FAIL**

## FAIL: 1 references

```
"What we take" does not name the reused item pages/admin-openings
"What we take" does not name the reused item theming/palette
"What we take" does not name the reused item theming/typography
"What we take" does not name the reused item theming/spacing-radius-shadow
```

## PASS: 2 cited

```
client/admin/app/(workspace)/problem-reports/page.tsx
client/admin/components/problem-reports-admin/problem-reports-admin.css
client/admin/components/problem-reports-admin/problem-reports-admin.tsx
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
npx playwright test qa/tests/works/admin/pages-problem-reports.works.spec.ts --project=works-admin --reporter=line (12 s)
Running 3 tests using 1 worker
[1/3] [works-admin] › qa\tests\works\admin\pages-problem-reports.works.spec.ts:19:5 › a buyer's report on a held order: read it, refund the buyer and charge the seller
[2/3] [works-admin] › qa\tests\works\admin\pages-problem-reports.works.spec.ts:68:5 › a listing report: dismissed with a note, and another takes the listing down
[3/3] [works-admin] › qa\tests\works\admin\pages-problem-reports.works.spec.ts:103:5 › without an admin session the page is not reachable
  3 passed (11.0s)
```

## PASS: 6 stable (3 runs)

```
baselines: 42 files in design/baselines/redesign/admin/pages-problem-reports.visual.spec.ts
run 1: PASS in 40 s (21 passed (38.4s))
run 2: PASS in 44 s (21 passed (42.5s))
run 3: PASS in 45 s (21 passed (43.6s))
```

## FAIL: 7 suite

```
npx playwright test --project=visual-admin --project=rd-admin-390 --project=rd-admin-768 --project=rd-admin-1440 --update-snapshots=none --reporter=line --workers=3 --retries=1 (722 s)
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-users.visual.spec.ts:99:5 › users: delete dialog @pages/admin-users 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: to-check @pages/admin-verification 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: approved @pages/admin-verification 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: refused @pages/admin-verification 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: empty @pages/admin-verification 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: loading @pages/admin-verification 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:59:7 › verification: error @pages/admin-verification 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:65:5 › verification: photo no longer stored @pages/admin-verification 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:71:5 › verification: approve dialog @pages/admin-verification 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-verification.visual.spec.ts:78:5 › verification: refuse dialog error @pages/admin-verification 
  3 flaky
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-openings.visual.spec.ts:72:7 › openings: reviewed @pages/admin-openings 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-openings.visual.spec.ts:72:7 › openings: locker @pages/admin-openings 
    [rd-admin-1440] › qa\tests\visual\redesign\admin\pages-openings.visual.spec.ts:72:7 › openings: empty @pages/admin-openings 
  330 passed (12.0m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (14 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (40 s)
├ ○ /subscriptions                       2.83 kB         166 kB
├ ○ /top-ups                             4.73 kB         462 kB
├ ○ /transactions                        8.78 kB         466 kB
├ ○ /users                               10.6 kB         416 kB
└ ○ /verification                        5.11 kB         165 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.36 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:32928) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///E:/UniThrift/dev/client/admin/hero.ts?id=1794498812315 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to E:\UniThrift\dev\client\admin\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
