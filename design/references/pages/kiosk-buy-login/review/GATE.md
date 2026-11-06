# Gate: pages/kiosk-buy-login

2026-11-06T16:21:13.859Z, at e1d78a5 + uncommitted changes. Verdict: **PASS**

## PASS: 1 references

```
0 refs:
```

## PASS: 2 cited

```
client/kiosk/app/(rebuilt)/buy/login/page.tsx
client/kiosk/components/buy-login/buy-login-screen.tsx
client/kiosk/components/buy-login/buy-login.css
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
npx playwright test qa/tests/works/kiosk/pages-buy-login.works.spec.ts --project=works-kiosk --reporter=line (11 s)
Running 5 tests using 5 workers
[1/5] [works-kiosk] › qa\tests\works\kiosk\pages-buy-login.works.spec.ts:27:5 › a real buyer signs in: one login request, a live session, then /buy/browse
[2/5] [works-kiosk] › qa\tests\works\kiosk\pages-buy-login.works.spec.ts:72:5 › Back, Cancel, the sign-up QR and the shared-screen promise
[3/5] [works-kiosk] › qa\tests\works\kiosk\pages-buy-login.works.spec.ts:45:5 › a wrong password: the refusal in words, still here, the email kept
[4/5] [works-kiosk] › qa\tests\works\kiosk\pages-buy-login.works.spec.ts:57:5 › empty and malformed fields: each says why, nothing is sent
[5/5] [works-kiosk] › qa\tests\works\kiosk\pages-buy-login.works.spec.ts:86:5 › the API down: said in words
  5 passed (9.3s)
```

## PASS: 6 stable (3 runs)

```
baselines: 8 files in design/baselines/redesign/kiosk/pages-buy-login.visual.spec.ts
run 1: PASS in 7 s (4 passed (5.3s))
run 2: PASS in 7 s (4 passed (5.0s))
run 3: PASS in 6 s (4 passed (4.6s))
```

## PASS: 7 suite

```
npx playwright test --project=visual-kiosk --project=rd-kiosk-1080 --update-snapshots=none --reporter=line --workers=2 --retries=1 (90 s)
[46/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy-login.visual.spec.ts:36:5 › buy-login refused @pages/kiosk-buy-login
[47/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy-login.visual.spec.ts:46:5 › buy-login busy @pages/kiosk-buy-login
[48/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:38:5 › buy empty @pages/kiosk-buy
[49/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:43:5 › buy typed @pages/kiosk-buy
[50/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:49:5 › buy checking @pages/kiosk-buy
[51/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:58:5 › buy refused @pages/kiosk-buy
[52/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-buy.visual.spec.ts:71:5 › buy accepted @pages/kiosk-buy
[53/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle populated @pages/kiosk-welcome
[54/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle empty @pages/kiosk-welcome
[55/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle error @pages/kiosk-welcome
[56/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:17:7 › welcome idle loading @pages/kiosk-welcome
[57/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\pages-welcome.visual.spec.ts:26:5 › welcome choose populated @pages/kiosk-welcome
[58/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\sprites-attract-art.visual.spec.ts:8:5 › attract art harness @sprites/attract-art
[59/59] [rd-kiosk-1080] › qa\tests\visual\redesign\kiosk\sprites-instruction-art.visual.spec.ts:8:5 › instruction art harness @sprites/instruction-art
  59 passed (1.5m)
```

## PASS: 8 typecheck

```
npx tsc --noEmit -p . (6 s)

npx tsc --noEmit -p . (4 s)
```

## PASS: 9 build

```
npx next build (35 s)
├ ○ /buy/login                             277 B         164 kB
├ ○ /buy/success                         4.67 kB         394 kB
├ ƒ /harness/[[...item]]                 13.9 kB         369 kB
├ ○ /return                              1.72 kB         395 kB
├ ○ /sell                                  142 B         103 kB
├ ○ /sell/code                           2.53 kB         396 kB
├ ○ /sell/place                          3.45 kB         393 kB
├ ○ /sell/slot                           3.58 kB         393 kB
└ ○ /welcome                             6.48 kB         166 kB
+ First Load JS shared by all             103 kB
  ├ chunks/1255-6ebf057db5be2061.js      46.1 kB
  ├ chunks/4bd1b696-100b9d70ed4e49c1.js  54.2 kB
  └ other shared chunks (total)          2.23 kB
○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
