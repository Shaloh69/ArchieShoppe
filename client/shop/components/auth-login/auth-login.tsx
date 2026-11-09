"use client";

// Reference: design/references/pages/shop-auth-login/
//
// Sign in. Email and password with Show/Hide, field-level checks before anything is sent, the API's refusal said once in an
// error summary (never which of the two was wrong), "Forgot your password?" and "Create an account" always in reach, and the
// shop right now beside the form (AuthShell). ?next= is honoured for same-origin paths only (a card's heart sends it).

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { AuthShell } from "@/components/auth-shell/auth-shell";
import { Button } from "@/components/button/button";
import { ErrorSummary, FormActions, FormField, FormLayout, type FormErrorItem } from "@/components/form-layout/form-layout";
import { reasonFor } from "@/components/inline-loading/inline-loading";
import { PasswordField, TextField } from "@/components/text-field/text-field";
import { useAuth } from "@/contexts/auth-context";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function safeNext(next: string | null | undefined): string {
  return next && /^\/(?![/\\])/.test(next) ? next : "/browse";
}

export function LoginForm({ onSignedIn }: { onSignedIn?: (to: string) => void }) {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FormErrorItem[]>([]);
  const [message, setMessage] = useState("");
  // Phase 5E E8.3: the account was deactivated by an admin (at sign-in, or ?deactivated=1 after a refused session).
  const [deactivated, setDeactivated] = useState(false);
  const [busy, setBusy] = useState(false);
  const [focusKey, setFocusKey] = useState(0);
  const sending = useRef(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("deactivated") === "1") setDeactivated(true);
  }, []);

  const fieldError = (name: string) => errors.find((e) => e.name === name)?.message;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending.current) return;
    const found: FormErrorItem[] = [];
    if (!email.trim()) found.push({ name: "email", message: "Enter your email." });
    else if (!EMAIL.test(email.trim())) found.push({ name: "email", message: "Enter an email like you@uclm.edu.ph." });
    if (!password) found.push({ name: "password", message: "Enter your password." });
    setMessage("");
    setDeactivated(false);
    setErrors(found);
    if (found.length) return setFocusKey((k) => k + 1);

    sending.current = true;
    setBusy(true);
    try {
      await login(email.trim(), password);
      const to = safeNext(new URLSearchParams(window.location.search).get("next"));
      if (onSignedIn) onSignedIn(to);
      else router.push(to);
    } catch (err) {
      if ((err as { code?: string }).code === "ACCOUNT_DEACTIVATED") setDeactivated(true);
      else setMessage(reasonFor(err));
      setFocusKey((k) => k + 1);
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  return (
    <FormLayout onSubmit={submit} aria-label="Log in" data-login-form="">
      {deactivated ? (
        <ErrorSummary
          title="This account is deactivated"
          message="UniThrift has deactivated this account, so it cannot sign in. Your money and orders are kept. Contact UniThrift support to ask for a review."
          focusKey={focusKey}
          data-login-deactivated=""
        />
      ) : (
        <ErrorSummary errors={errors} message={message} focusKey={focusKey} />
      )}
      <FormField>
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@uclm.edu.ph"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={fieldError("email")}
        />
      </FormField>
      <FormField>
        <PasswordField label="Password" name="password" value={password} onChange={(e) => setPassword(e.target.value)} error={fieldError("password")} />
      </FormField>
      <p className="type-body-sm">
        <Link href="/auth/forgot" className="auth-link" data-login-forgot="">
          Forgot your password?
        </Link>
      </p>
      <FormActions>
        <Button type="submit" size="lg" block loading={busy} data-login-submit="">
          Log in
        </Button>
      </FormActions>
    </FormLayout>
  );
}

export function AuthLogin({ onSignedIn }: { onSignedIn?: (to: string) => void }) {
  return (
    <AuthShell name="login" pose="wave" line="Welcome back. Your lockers are where you left them.">
      <div className="auth-head">
        <h1 className="type-title-1" data-login-title="">
          Log in
        </h1>
        <p className="type-body text-paper-11">Use the email you registered with.</p>
      </div>
      <LoginForm onSignedIn={onSignedIn} />
      <p className="type-body-sm auth-switch" data-login-switch="">
        New to UniThrift?{" "}
        <Link href="/auth/register" className="auth-link" data-login-register="">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}
