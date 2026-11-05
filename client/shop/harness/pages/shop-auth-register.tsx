"use client";

// Reference: design/references/pages/shop-auth-login/ (the sign-in family). Preview of the rebuilt register page.

import { AuthRegister } from "@/components/auth-register/auth-register";

export default function ShopAuthRegisterHarness() {
  return (
    <div data-harness-ready="" data-register-ready="">
      <AuthRegister />
    </div>
  );
}
