"use client";

// Reference: design/references/pages/kiosk-buy-login/ (built from gated items: components/screen-header, elements/text-input
// (kiosk copy, touch size), elements/button, elements/qr-code, theming/*).
//
// /buy/login: sign in to shop at the kiosk. The flow's header (Back to the code screen, Cancel to the start), one form card
// (email, password with Show, one Sign in), the refusal in words on the form itself, what you can do once in, a QR to sign up
// on your phone, and the shared-screen promise (signed out when you finish or after 45 s without a touch).

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/contexts/auth-context";
import { ScreenHeader } from "@/components/screen-header/screen-header";
import { PasswordField, TextField } from "@/components/text-field/text-field";
import { QrBlock } from "@/components/qr-code/qr-code";
import { Icon } from "@/components/icon/icon";
import { SHOP_URL } from "@/components/welcome/slides";
import { IDLE_MS, WARN_MS } from "@/components/idle-prompt/idle-prompt";

import "./buy-login.css";

export const SHOP_STEPS = ["Sign in", "Pick", "Pay", "Open"];

/** The API's refusals of a sign-in, said so a person can act on them. */
export function signInRefusal(e: unknown): string {
  const status = (e as { status?: number }).status;
  if (status === 401) return "That email and password do not match an account.";
  if (status === 403) return "This account cannot shop at the kiosk. Ask an attendant.";
  if (status === 429) return "Too many tries. Wait a few minutes, then try again.";
  if (status === undefined || status >= 500) return "Could not reach UniThrift just now. Try again.";
  return (e as Error).message || "Could not sign you in.";
}

const ONCE_IN = [
  { icon: "browse", text: "See everything in the lockers right now" },
  { icon: "wallet", text: "Pay from your UniThrift wallet" },
  { icon: "locker", text: "Your locker opens right here" },
] as const;

export function BuyLoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = "Type the email of your UniThrift account.";
    if (password.length < 6) next.password = "Type your password (6 characters or more).";
    setErrors(next);
    if (next.email || next.password) return;
    setBusy(true);
    try {
      await login(email.trim(), password);
      router.push("/buy/browse");
    } catch (err) {
      setErrors({ form: signInRefusal(err) });
      setBusy(false);
    }
  };

  const seconds = Math.round((IDLE_MS + WARN_MS) / 1000);

  return (
    <div className="bl" data-buy-login={busy ? "busy" : errors.form ? "refused" : "ready"}>
      <ScreenHeader
        steps={SHOP_STEPS}
        current={0}
        title="Sign in to shop here"
        description="With your UniThrift account, the same one as on the website."
        onBack={() => router.push("/buy")}
        onCancel={() => router.push("/welcome")}
      />

      <form className="bl-form" onSubmit={submit} noValidate aria-describedby={errors.form ? "bl-refused" : undefined}>
        {errors.form && (
          <p id="bl-refused" className="bl-refused type-body-lg" role="alert" data-bl-refused="">
            <Icon name="error" size="sm" />
            {errors.form}
          </p>
        )}
        <TextField
          size="touch"
          label="Email"
          type="email"
          autoComplete="off"
          inputMode="email"
          value={email}
          error={errors.email}
          disabled={busy}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@uclm.edu.ph"
        />
        <PasswordField
          size="touch"
          label="Password"
          autoComplete="off"
          value={password}
          error={errors.password}
          disabled={busy}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button type="submit" className="bl-submit type-title-4" disabled={busy} data-bl-submit="">
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <div className="bl-cards">
        <section className="bl-card" aria-labelledby="bl-once">
          <h2 id="bl-once" className="type-title-4">
            Once you are in
          </h2>
          <ul className="bl-list">
            {ONCE_IN.map((r) => (
              <li key={r.icon} className="type-body">
                <span className="bl-list-icon">
                  <Icon name={r.icon} size="sm" />
                </span>
                {r.text}
              </li>
            ))}
          </ul>
        </section>
        <section className="bl-card bl-new" aria-labelledby="bl-new">
          <h2 id="bl-new" className="type-title-4">
            New to UniThrift?
          </h2>
          <QrBlock value={`${SHOP_URL.replace(/\/$/, "")}/auth/register`} label="Sign up on your phone" size="md" />
        </section>
      </div>

      <p className="bl-shared type-body-sm text-paper-11" data-bl-shared="">
        <Icon name="person" size="xs" />
        A shared screen: you are signed out when you finish, or after {seconds} seconds without a touch.
      </p>
    </div>
  );
}
