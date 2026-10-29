"use client";

import { useState } from "react";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Button } from "@heroui/button";
import { Input } from "@heroui/input";

import { useAuth } from "@/contexts/auth-context";
import { notifyError, notifySuccess } from "@/lib/unithrift-toast";

const INPUT_WRAP =
  "bg-surface-bg-3 border border-border-strong focus-within:border-brand-primary-400 transition-colors";

const ROLES = [
  {
    value: "BUYER",
    label: "Buyer",
    emoji: "🛍️",
    desc: "Browse and purchase items",
  },
  {
    value: "SELLER",
    label: "Seller",
    emoji: "🏷️",
    desc: "List and sell your items",
  },
];

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [role, setRole] = useState("BUYER");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const passwordsMatch = confirm === "" || password === confirm;
  const isStrong = password.length >= 8;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !password) {
      notifyError({
        title: "Fill in all fields",
        description: "Full name, email, and password are required.",
      });
      return;
    }
    if (!isStrong) {
      notifyError({
        title: "Password too short",
        description: "Use at least 8 characters.",
      });
      return;
    }
    if (password !== confirm) {
      notifyError({
        title: "Passwords don't match",
        description: "Re-enter the same password in both fields.",
      });
      return;
    }

    setLoading(true);
    try {
      await register(fullName.trim(), email.trim(), password, role);
      notifySuccess({
        title: "Account created!",
        description: "You can now log in with your credentials.",
      });
      router.push("/auth/login");
    } catch (err) {
      notifyError({
        title: "Registration failed",
        description: (err as Error).message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      className="w-full max-w-sm space-y-6"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.26, ease: [0.25, 0.1, 0.25, 1] }}
    >
      {/* Header */}
      <div className="text-center">
        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-primary-600 text-3xl shadow-lg">
          🎓
        </div>
        <h1 className="text-2xl font-extrabold text-text-1">Create account</h1>
        <p className="mt-1 text-sm text-text-3">
          Join the UCLM Student Marketplace
        </p>
      </div>

      {/* Form card */}
      <div className="rounded-2xl border border-border-subtle bg-surface-bg-1 p-6 shadow-sm">
        {/* Phase 5B §5B.7 (template: design/templates/shop-auth-register.png): labels sit in
            the flow above their field ("outside" floated them into the 7px gap under the
            previous field), and the role choice reads as a radio group. */}
        <form className="space-y-5" onSubmit={onSubmit}>
          {/* Full name */}
          <Input
            classNames={{ inputWrapper: INPUT_WRAP }}
            label="Full name"
            labelPlacement="outside-top"
            placeholder="Juan dela Cruz"
            value={fullName}
            onValueChange={setFullName}
          />

          {/* Email */}
          <Input
            classNames={{ inputWrapper: INPUT_WRAP }}
            label="Email"
            labelPlacement="outside-top"
            placeholder="you@uclm.edu"
            type="email"
            value={email}
            onValueChange={setEmail}
          />

          {/* Password */}
          <div className="space-y-1">
            <Input
              classNames={{ inputWrapper: INPUT_WRAP }}
              label="Password"
              labelPlacement="outside-top"
              placeholder="Min. 8 characters"
              type={showPass ? "text" : "password"}
              value={password}
              onValueChange={setPassword}
              endContent={
                <button
                  type="button"
                  className="text-text-4 hover:text-text-2 transition-colors text-xs"
                  onClick={() => setShowPass((v) => !v)}
                >
                  {showPass ? "Hide" : "Show"}
                </button>
              }
            />
            {/* Strength indicator */}
            {password.length > 0 && (
              <div className="flex items-center gap-2">
                <div className="flex gap-1">
                  {[1, 2, 3].map((lvl) => (
                    <div
                      key={lvl}
                      className={`h-1 w-8 rounded-full transition-colors duration-200 ${
                        password.length >= lvl * 4
                          ? lvl === 1
                            ? "bg-status-danger-600"
                            : lvl === 2
                              ? "bg-status-warning-600"
                              : "bg-brand-green-600"
                          : "bg-border-strong"
                      }`}
                    />
                  ))}
                </div>
                <span
                  className={`text-xs font-medium ${
                    password.length >= 12
                      ? "text-brand-green-600"
                      : password.length >= 8
                        ? "text-status-warning-600"
                        : "text-status-danger-600"
                  }`}
                >
                  {password.length >= 12
                    ? "Strong"
                    : password.length >= 8
                      ? "Good"
                      : "Weak"}
                </span>
              </div>
            )}
          </div>

          {/* Confirm password */}
          <div className="space-y-1">
            <Input
              classNames={{
                inputWrapper: `${INPUT_WRAP} ${
                  !passwordsMatch ? "!border-status-danger-600" : ""
                }`,
              }}
              label="Confirm password"
              labelPlacement="outside-top"
              placeholder="Repeat your password"
              type="password"
              value={confirm}
              onValueChange={setConfirm}
            />
            {!passwordsMatch && (
              <p className="text-xs text-status-danger-600">
                Passwords don't match
              </p>
            )}
          </div>

          {/* Role picker */}
          <div className="space-y-2">
            <p className="text-sm font-medium text-text-1" id="role-label">I want to…</p>
            <div aria-labelledby="role-label" className="grid grid-cols-2 gap-3" role="radiogroup">
              {ROLES.map((r) => {
                const selected = role === r.value;
                return (
                  <button
                    key={r.value}
                    aria-checked={selected}
                    role="radio"
                    type="button"
                    onClick={() => setRole(r.value)}
                    className={`focus-ring relative flex flex-col items-start justify-start rounded-xl border p-3.5 pr-8 text-left transition-all duration-150 ${
                      selected
                        ? "border-brand-primary-500 bg-brand-primary-50 ring-2 ring-brand-primary-200/60"
                        : "border-border-subtle bg-surface-bg-3 hover:border-brand-primary-300"
                    }`}
                  >
                    <span
                      aria-hidden
                      className={`absolute right-3 top-3 flex h-4 w-4 items-center justify-center rounded-full border-2 ${
                        selected ? "border-brand-primary-600" : "border-border-strong"
                      }`}
                    >
                      {selected ? <span className="h-2 w-2 rounded-full bg-brand-primary-600" /> : null}
                    </span>
                    <span className="text-xl">{r.emoji}</span>
                    <p
                      className={`mt-1 text-sm font-semibold ${selected ? "text-brand-primary-700" : "text-text-1"}`}
                    >
                      {r.label}
                    </p>
                    <p className="text-xs text-text-3">{r.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <Button
            className="btn-cta mt-2 h-11 w-full rounded-xl text-base font-semibold"
            isLoading={loading}
            isDisabled={!passwordsMatch || !isStrong}
            type="submit"
          >
            Create account
          </Button>
        </form>

        <p className="mt-4 text-center text-sm text-text-3">
          Already have an account?{" "}
          <NextLink
            className="font-semibold text-brand-primary-600 hover:underline"
            href="/auth/login"
          >
            Log in
          </NextLink>
        </p>
      </div>

      {/* Terms note */}
      <p className="px-2 text-center text-xs text-text-3">
        By creating an account you agree to the UniThrift Terms of Service and
        Privacy Policy.
      </p>
    </motion.div>
  );
}
