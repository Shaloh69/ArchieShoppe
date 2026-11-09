# Gate: pages/admin-chat-moderation

2026-11-09T16:30:07.299Z, at 995264a + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/admin/app/(workspace)/chat-moderation/page.tsx
client/admin/components/chat-moderation/chat-moderation.css
client/admin/components/chat-moderation/chat-moderation.tsx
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
npx playwright test qa/tests/works/admin/pages-chat-moderation.works.spec.ts --project=works-admin --reporter=line (10 s)
Running 2 tests using 1 worker
[1/2] [works-admin] › qa\tests\works\admin\pages-chat-moderation.works.spec.ts:14:5 › remove, dismiss, mute and unmute a real report
[2/2] [works-admin] › qa\tests\works\admin\pages-chat-moderation.works.spec.ts:72:5 › without an admin session the page is not reachable
  2 passed (8.5s)
```

## PASS: 6 stable (3 runs)

```
baselines: 42 files in design/baselines/redesign/admin/pages-chat-moderation.visual.spec.ts
run 1: PASS in 50 s (21 passed (48.4s))
run 2: PASS in 55 s (21 passed (52.6s))
run 3: PASS in 49 s (21 passed (46.6s))
```

## PASS: 7 suite

```
shared batch run at 995264a7 (suite-admin-995264a7.json):
npx playwright test --project=visual-admin --update-snapshots=none --reporter=line --workers=3 --retries=1 (394 s)
Running 191 tests using 3 workers
  191 passed (6.5m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (13 s)

npx tsc --noEmit -p . (5 s)
```

## PASS: 9 build

```
npx next build (58 s)
├ ○ /stock                               5.88 kB         167 kB
├ ○ /subscriptions                       2.81 kB         164 kB
├ ○ /top-ups                             4.74 kB         462 kB
├ ○ /transactions                        10.9 kB         465 kB
└ ○ /users                               4.22 kB         458 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.27 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
(node:15092) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///D:/Projects-Shem/Thesis/2026/ArchieShoppe/client/admin/hero.ts?id=1794241774986 is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to D:\Projects-Shem\Thesis\2026\ArchieShoppe\client\admin\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
```
