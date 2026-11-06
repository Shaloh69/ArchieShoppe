# Gate: motion/code-entry-feedback

2026-11-06T09:57:45.458Z, at fd6480a + uncommitted changes. Verdict: **FAIL**

## PASS: 1 references

```
2 refs: ref-01-dribbble-pin-entry-reject-accept-frames.png, ref-02-dribbble-passcode-typed-frames.png
```

## PASS: 2 cited

```
client/kiosk/components/keypad/keypad.css
client/kiosk/components/keypad/keypad.tsx
client/kiosk/harness/motion/code-entry-feedback.tsx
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

## FAIL: 5 works

```
npx playwright test qa/tests/works/kiosk/motion-code-entry-feedback.works.spec.ts --project=works-kiosk --reporter=line (3 s)
[kiosk] > unithrift-kiosk@0.0.1 dev
[kiosk] > next dev --turbopack --port 3003
[kiosk] 
[kiosk] 
Error: Process from config.webServer exited early.
[kiosk]  ⨯ Failed to start server
[kiosk] Error: listen EADDRINUSE: address already in use :::3003
[kiosk]     at <unknown> (Error: listen EADDRINUSE: address already in use :::3003)
[kiosk]     at new Promise (<anonymous>) {
[kiosk]   code: 'EADDRINUSE',
[kiosk]   errno: -4091,
[kiosk]   syscall: 'listen',
[kiosk]   address: '::',
[kiosk]   port: 3003
[kiosk] }
```

## FAIL: 6 stable (3 runs)

```
baselines: 2 files in design/baselines/redesign/kiosk/motion-code-entry-feedback.visual.spec.ts
run 1: FAIL in 3 s (no summary)
Error: Process from config.webServer exited early.
[kiosk]  ⨯ Failed to start server
[kiosk] Error: listen EADDRINUSE: address already in use :::3003
[kiosk]     at <unknown> (Error: listen EADDRINUSE: address already in use :::3003)
```

## FAIL: 7 suite

```
npx playwright test --project=visual-kiosk --project=rd-kiosk-1080 --update-snapshots=none --reporter=line --workers=2 --retries=1 (3 s)
[kiosk] > unithrift-kiosk@0.0.1 dev
[kiosk] > next dev --turbopack --port 3003
[kiosk] 
[kiosk] 
Error: Process from config.webServer exited early.
[kiosk]  ⨯ Failed to start server
[kiosk] Error: listen EADDRINUSE: address already in use :::3003
[kiosk]     at <unknown> (Error: listen EADDRINUSE: address already in use :::3003)
[kiosk]     at new Promise (<anonymous>) {
[kiosk]   code: 'EADDRINUSE',
[kiosk]   errno: -4091,
[kiosk]   syscall: 'listen',
[kiosk]   address: '::',
[kiosk]   port: 3003
[kiosk] }
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (3 s)

npx tsc --noEmit -p . (3 s)
```

## PASS: 9 build

```
npx next build (32 s)
├ ○ /buy/login                           11.3 kB         401 kB
├ ○ /buy/success                         4.77 kB         395 kB
├ ƒ /harness/[[...item]]                 14.9 kB         305 kB
├ ○ /return                              1.73 kB         396 kB
├ ○ /sell                                  135 B         103 kB
├ ○ /sell/code                           2.56 kB         397 kB
├ ○ /sell/place                          3.54 kB         394 kB
├ ○ /sell/slot                           3.67 kB         394 kB
└ ○ /welcome                             6.64 kB         338 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.17 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
