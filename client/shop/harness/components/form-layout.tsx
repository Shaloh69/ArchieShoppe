"use client";

// Reference: design/references/shop/components/form-layout/
//
// Harness for the shop's form layout: a profile form at rest, with its fields refused and the
// error summary, refused by the API, sending and saved; a longer sell-style form showing sections
// with a glyph and a hint, a row of two, and field widths. Live: ?live=profile edits the signed-in
// account's name and password (PATCH /api/users/me) with the same parts.

import { useEffect, useState, type FormEvent, type ReactNode } from "react";

import { Button } from "@/components/button/button";
import { ErrorSummary, FormActions, FormField, FormLayout, FormRow, FormSection, type FormErrorItem } from "@/components/form-layout/form-layout";
import { modalErrorMessage } from "@/components/modal/modal";
import { PasswordField, TextArea, TextField } from "@/components/text-field/text-field";
import { useAuth } from "@/contexts/auth-context";
import { usersApi } from "@/lib/api-client";

const noop = () => {};

type Phase = "rest" | "busy" | "saved";

interface ProfileProps {
  name?: string;
  password?: string;
  errors?: FormErrorItem[];
  message?: string;
  phase?: Phase;
  focusKey?: number;
  onSubmit?: (e: FormEvent<HTMLFormElement>) => void;
  onCancel?: () => void;
}

/** The profile form: PATCH /api/users/me takes fullName (2-100) and newPassword (8+). */
function ProfileForm({ name = "Ana Reyes", password = "", errors = [], message = "", phase = "rest", focusKey = 0, onSubmit = (e) => e.preventDefault(), onCancel = noop }: ProfileProps) {
  const by = Object.fromEntries(errors.map((e) => [e.name, e.message]));
  const busy = phase === "busy";
  return (
    <FormLayout onSubmit={onSubmit} data-profile-form="" aria-busy={busy || undefined}>
      <ErrorSummary errors={errors} message={message} focusKey={focusKey} />
      <FormSection legend="Your details" hint="Buyers see your first name and the first letter of your last.">
        <FormField width="medium">
          <TextField name="fullName" label="Full name" autoComplete="name" defaultValue={name} error={by.fullName} maxLength={100} disabled={busy} />
        </FormField>
        <FormField width="medium">
          <PasswordField
            name="newPassword"
            label="New password"
            optional
            hint="At least 8 characters. Leave it empty to keep your password."
            autoComplete="new-password"
            defaultValue={password}
            error={by.newPassword}
            disabled={busy}
          />
        </FormField>
      </FormSection>
      <div className="flex flex-col gap-sp-3">
        {phase === "saved" && (
          <p className="type-body-sm font-semibold text-positive-11" role="status" data-form-saved="">
            Saved
          </p>
        )}
        <FormActions>
          <Button variant="outline" onClick={onCancel} disabled={busy} data-form-cancel="">
            Cancel
          </Button>
          <Button type="submit" loading={busy} data-form-submit="">
            Save changes
          </Button>
        </FormActions>
      </div>
    </FormLayout>
  );
}

/** A longer form (the sell page's shape): three sections, a glyph and hint on each, a row, widths. */
function SellForm() {
  return (
    <FormLayout onSubmit={(e) => e.preventDefault()} data-sell-form="">
      <FormSection legend="The item" icon="sell" hint="Say what it is the way you would to a friend.">
        <TextField name="title" label="Title" defaultValue="Denim jacket, size M" />
        <TextArea name="description" label="Description" rows={4} defaultValue="Worn twice. No stains; one small repair inside the left cuff." />
      </FormSection>
      <FormSection legend="Price" icon="wallet">
        <FormRow>
          <FormField width="short">
            <TextField name="price" label="Price (₱)" inputMode="decimal" defaultValue="150" />
          </FormField>
          <FormField width="short">
            <TextField name="floor" label="Lowest price" optional inputMode="decimal" defaultValue="" />
          </FormField>
        </FormRow>
      </FormSection>
      <FormSection legend="The locker" icon="locker" hint="You drop the item off after you list it.">
        <FormField width="medium">
          <TextField name="phone" label="Mobile number" optional hint="So the kiosk can text you." inputMode="tel" defaultValue="" />
        </FormField>
      </FormSection>
      <FormActions sticky>
        <Button variant="outline">Back</Button>
        <Button type="submit">List my item</Button>
      </FormActions>
    </FormLayout>
  );
}

// ── live ──────────────────────────────────────────────────────────────────────

function LiveProfile() {
  const { user, loading, refreshUser } = useAuth();
  const [phase, setPhase] = useState<Phase>("rest");
  const [errors, setErrors] = useState<FormErrorItem[]>([]);
  const [message, setMessage] = useState("");
  const [focusKey, setFocusKey] = useState(0);
  if (loading) return <p className="type-body-sm text-paper-11">Reading who is signed in…</p>;
  if (!user) return <p className="type-body-sm" data-live-profile="out">Nobody is signed in.</p>;

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (phase === "busy") return;
    const data = new FormData(e.currentTarget);
    const fullName = String(data.get("fullName") ?? "").trim();
    const newPassword = String(data.get("newPassword") ?? "");
    const refused: FormErrorItem[] = [];
    if (fullName.length < 2) refused.push({ name: "fullName", message: "Enter your full name, at least 2 characters" });
    if (newPassword && newPassword.length < 8) refused.push({ name: "newPassword", message: "Use at least 8 characters, or leave it empty" });
    setFocusKey((k) => k + 1);
    setMessage("");
    setErrors(refused);
    if (refused.length) return;
    setPhase("busy");
    try {
      await usersApi.updateMe({ fullName, ...(newPassword ? { newPassword } : {}) });
      await refreshUser();
      setPhase("saved");
    } catch (err) {
      setPhase("rest");
      setMessage(modalErrorMessage(err));
    }
  };

  return (
    <div data-live-profile="in">
      <p className="type-body mb-sp-4" data-live-name={user.fullName}>
        {user.fullName}
      </p>
      <ProfileForm key={user.fullName} name={user.fullName} errors={errors} message={message} phase={phase} focusKey={focusKey} onSubmit={submit} />
    </div>
  );
}

// ── page ──────────────────────────────────────────────────────────────────────

function Frame({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-sp-3" data-frame={id}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

const REFUSED: FormErrorItem[] = [
  { name: "fullName", message: "Enter your full name, at least 2 characters" },
  { name: "newPassword", message: "Use at least 8 characters, or leave it empty" },
];

export default function FormLayoutHarness() {
  const [live, setLive] = useState<string | null>(null);
  useEffect(() => {
    setLive(new URLSearchParams(window.location.search).get("live"));
  }, []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop components</p>
        <h1 className="type-title-1 mb-sp-3">Form layout</h1>
        <p className="type-body text-paper-11">
          Sections that ask a question, fields as wide as their answer, one summary of what went wrong, and one place for
          the actions.
        </p>
      </header>

      {live === "profile" && (
        <section aria-labelledby="live" className="mb-sp-8">
          <h2 id="live" className="type-title-2 mb-sp-4">
            Live: the real API
          </h2>
          <LiveProfile />
        </section>
      )}

      <section aria-labelledby="states" className="mb-sp-8">
        <h2 id="states" className="type-title-2 mb-sp-4">
          States
        </h2>
        <div className="grid gap-sp-8 lg:grid-cols-2">
          <Frame id="rest" label="at rest">
            <ProfileForm />
          </Frame>
          <Frame id="fields" label="fields refused: the summary links to each">
            <ProfileForm name="A" password="short" errors={REFUSED} />
          </Frame>
          <Frame id="refused" label="refused by the API: its reason, nothing changed">
            <ProfileForm message="No connection. Nothing was changed; try again." />
          </Frame>
          <Frame id="busy" label="sending: fields off, the action spins">
            <ProfileForm phase="busy" />
          </Frame>
          <Frame id="saved" label="saved">
            <ProfileForm phase="saved" />
          </Frame>
        </div>
      </section>

      <section aria-labelledby="long" className="mb-sp-8">
        <h2 id="long" className="type-title-2 mb-sp-4">
          A longer form
        </h2>
        <Frame id="sell" label="sections with a glyph and a hint, a row of two, short and medium widths, the actions stay while it scrolls on a phone">
          <div className="max-h-[640px] overflow-y-auto rounded-card border border-paper-6 bg-paper-1 p-sp-4" data-scroll-frame="">
            <SellForm />
          </div>
        </Frame>
      </section>
    </main>
  );
}
