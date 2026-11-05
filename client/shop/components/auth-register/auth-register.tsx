"use client";

// Reference: design/references/pages/shop-auth-register/ (its NOTES.md); built from design/references/pages/shop-auth-login/ (same family: Poshmark's one-sheet card, Depop's quiet frame; the
// follow-up of the login page applies: AuthShell, field checks before sending, one error summary, the shelf pane).
//
// Create an account: name, email, password (8+, with a strength line) and its confirmation, buyer or seller as two cards.
// The API's 409 (email taken) is said on the email field with a way to log in. Success does not bounce away: it says the
// account exists and offers Log in, carrying ?next=.

import { useRef, useState } from "react";
import Link from "next/link";

import { AuthShell } from "@/components/auth-shell/auth-shell";
import { safeNext } from "@/components/auth-login/auth-login";
import { Button, ButtonLink } from "@/components/button/button";
import { RadioGroup } from "@/components/choice/choice";
import { ErrorSummary, FormActions, FormField, FormLayout, type FormErrorItem } from "@/components/form-layout/form-layout";
import { Icon } from "@/components/icon/icon";
import { reasonFor } from "@/components/inline-loading/inline-loading";
import { PasswordField, TextField } from "@/components/text-field/text-field";
import { useAuth } from "@/contexts/auth-context";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function strengthOf(password: string): { level: 0 | 1 | 2 | 3; word: string } {
  if (!password) return { level: 0, word: "" };
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(password)).length;
  if (password.length < 8) return { level: 1, word: "Too short" };
  if (password.length >= 12 && kinds >= 3) return { level: 3, word: "Strong" };
  return kinds >= 2 ? { level: 2, word: "OK" } : { level: 1, word: "Weak: mix letters and numbers" };
}

const ROLES = [
  { value: "BUYER", label: "Buyer", hint: "Browse, pay from your wallet, pick up from a locker." },
  { value: "SELLER", label: "Seller", hint: "List items, rent a locker slot, get paid when the order completes." },
];

export function RegisterForm({ onCreated }: { onCreated: (email: string) => void }) {
  const { register } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [role, setRole] = useState("BUYER");
  const [errors, setErrors] = useState<FormErrorItem[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [focusKey, setFocusKey] = useState(0);
  const sending = useRef(false);
  const strength = strengthOf(password);
  const fieldError = (name: string) => errors.find((e) => e.name === name)?.message;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending.current) return;
    const found: FormErrorItem[] = [];
    if (fullName.trim().length < 2) found.push({ name: "fullName", message: "Enter your full name (2 or more characters)." });
    if (!EMAIL.test(email.trim())) found.push({ name: "email", message: email.trim() ? "Enter an email like you@uclm.edu.ph." : "Enter your email." });
    if (password.length < 8) found.push({ name: "password", message: "Use at least 8 characters." });
    else if (confirm !== password) found.push({ name: "confirm", message: "The two passwords are not the same." });
    setMessage("");
    setErrors(found);
    if (found.length) return setFocusKey((k) => k + 1);

    sending.current = true;
    setBusy(true);
    try {
      await register(fullName.trim(), email.trim(), password, role);
      onCreated(email.trim());
    } catch (err) {
      if ((err as { status?: number }).status === 409) setErrors([{ name: "email", message: "That email already has an account. Log in instead." }]);
      else setMessage(reasonFor(err));
      setFocusKey((k) => k + 1);
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  return (
    <FormLayout onSubmit={submit} aria-label="Create an account" data-register-form="">
      <ErrorSummary errors={errors} message={message} focusKey={focusKey} />
      <FormField>
        <TextField label="Full name" name="fullName" autoComplete="name" placeholder="Juan dela Cruz" value={fullName} onChange={(e) => setFullName(e.target.value)} error={fieldError("fullName")} />
      </FormField>
      <FormField>
        <TextField label="Email" name="email" type="email" autoComplete="email" inputMode="email" placeholder="you@uclm.edu.ph" value={email} onChange={(e) => setEmail(e.target.value)} error={fieldError("email")} />
      </FormField>
      <FormField>
        <PasswordField label="Password" name="password" autoComplete="new-password" hint="At least 8 characters." value={password} onChange={(e) => setPassword(e.target.value)} error={fieldError("password")} />
        {strength.level > 0 && (
          <p className="type-body-sm auth-strength" data-strength={strength.level} data-register-strength="">
            <span className="auth-strength-bar" aria-hidden />
            {strength.word}
          </p>
        )}
      </FormField>
      <FormField>
        <PasswordField label="Confirm password" name="confirm" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={fieldError("confirm")} />
      </FormField>
      <RadioGroup legend="I want to" name="role" variant="cards" options={ROLES} value={role} onValueChange={setRole} data-register-role="" />
      <FormActions>
        <Button type="submit" size="lg" block loading={busy} data-register-submit="">
          Create account
        </Button>
      </FormActions>
    </FormLayout>
  );
}

export function AuthRegister() {
  const [created, setCreated] = useState<string | null>(null);
  const next = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("next") : null;
  const loginHref = next ? `/auth/login?next=${encodeURIComponent(safeNext(next))}` : "/auth/login";
  return (
    <AuthShell name="register" pose={created ? "celebrate" : "carry"} line={created ? "You are in. Log in to start." : "Join your campus shop: lockers, a wallet and no meet-ups."}>
      {created ? (
        <div className="auth-head" data-register-done="">
          <h1 className="type-title-1">
            <Icon name="success" size="md" /> Account created
          </h1>
          <p className="type-body text-paper-11">
            You can log in as <strong>{created}</strong> now.
          </p>
          <ButtonLink href={loginHref} size="lg" block data-register-login="">
            Log in
          </ButtonLink>
        </div>
      ) : (
        <>
          <div className="auth-head">
            <h1 className="type-title-1" data-register-title="">
              Create an account
            </h1>
            <p className="type-body text-paper-11">For University of Cebu Lapu-Lapu and Mandaue students.</p>
          </div>
          <RegisterForm onCreated={setCreated} />
          <p className="type-body-sm auth-switch">
            Already have an account?{" "}
            <Link href={loginHref} className="auth-link" data-register-signin="">
              Log in
            </Link>
          </p>
        </>
      )}
    </AuthShell>
  );
}
