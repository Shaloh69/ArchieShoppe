# pages/shop-history: stability, 3 consecutive runs

2026-11-07T21:55:15.432Z

```
baselines: 48 files in design/baselines/redesign/shop/pages-history.visual.spec.ts
run 1: PASS in 40 s (24 passed (37.8s))
run 2: PASS in 89 s (24 passed (1.4m))
run 3: FAIL in 58 s (1 failed;   23 passed (56.3s))
[2/24] [rd-shop-390] › qa\tests\visual\redesign\shop\pages-history.visual.spec.ts:33:7 › orders purchases error @pages/shop-history
[12/24] [rd-shop-768] › qa\tests\visual\redesign\shop\pages-history.visual.spec.ts:33:7 › orders purchases error @pages/shop-history
[20/24] [rd-shop-1440] › qa\tests\visual\redesign\shop\pages-history.visual.spec.ts:33:7 › orders purchases error @pages/shop-history
    Error: loginAs(history) did not navigate away from /auth/login — is the local dev DB seeded?
    > 41 |       throw new Error(`loginAs(${role}) did not navigate away from ${loginPath} — is the local dev DB seeded?`);
    design\screenshots\test-runs\pages-history.visual-orders-purchases-empty-rd-shop-1440\test-failed-1.png
    Error Context: design\screenshots\test-runs\pages-history.visual-orders-purchases-empty-rd-shop-1440\error-context.md
  1 failed
```

Result: FAIL
