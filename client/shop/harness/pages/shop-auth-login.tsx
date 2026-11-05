"use client";

// Reference: design/references/pages/shop-auth-login/
// Preview of the rebuilt sign-in while the live /auth/login still serves the old page (the route and the auth layout switch
// together with register, when the old baselines are replaced). The same component the route renders.

import { AuthLogin } from "@/components/auth-login/auth-login";

export default function ShopAuthLoginHarness() {
  return (
    <div data-harness-ready="" data-login-ready="">
      <AuthLogin />
    </div>
  );
}
