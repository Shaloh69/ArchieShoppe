"use client";

// Reference: design/references/shop/components/modal/
//
// Harness for the shop's modal: every state of a confirm (a purchase, busy, refused, a danger
// action) and of a form (filled, fields refused, a whole-form refusal, saving, long enough to
// scroll), drawn in place on frames; below them two buttons that open the real thing in the top
// layer. Live: ?live=buy&item=<id> buys that item for whoever is signed in (POST /api/orders);
// ?live=profile edits the signed-in account's name and password (PATCH /api/users/me).

import { useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/button/button";
import { ConfirmDialog, FormDialog, FormError, type ModalPreview } from "@/components/modal/modal";
import { formatPeso, partsOf, PriceBreakdown } from "@/components/price/price";
import { RatingInput } from "@/components/rating/rating";
import { PasswordField, TextArea, TextField } from "@/components/text-field/text-field";
import { useAuth } from "@/contexts/auth-context";
import { itemsApi, ordersApi, usersApi, type ApiItem } from "@/lib/api-client";

const noop = () => {};

// ── what each dialog says ─────────────────────────────────────────────────────

function BuyBody({ price, serviceFee, total, pct, seller }: { price: number; serviceFee: number; total: number; pct?: number; seller?: string }) {
  return (
    <>
      <p>
        {formatPeso(total)} leaves your wallet now and is held until you pick the item up. You get a pickup code for the
        locker.
      </p>
      <PriceBreakdown price={price} serviceFee={serviceFee} total={total} pct={pct} seller={seller} className="mt-sp-4" />
    </>
  );
}

/** The profile form's fields and its checks, mirroring PATCH /api/users/me (fullName 2-100, newPassword 8+). */
function ProfileFields({ fieldErrors, name, password }: { fieldErrors: Record<string, string>; name?: string; password?: string }) {
  return (
    <>
      <TextField name="fullName" label="Full name" autoComplete="name" defaultValue={name} error={fieldErrors.fullName} maxLength={100} />
      <PasswordField
        name="newPassword"
        label="New password"
        optional
        hint="At least 8 characters. Leave it empty to keep your password."
        autoComplete="new-password"
        defaultValue={password}
        error={fieldErrors.newPassword}
      />
    </>
  );
}

function readProfile(form: HTMLFormElement) {
  const data = new FormData(form);
  const fullName = String(data.get("fullName") ?? "").trim();
  const newPassword = String(data.get("newPassword") ?? "");
  const fields: Record<string, string> = {};
  if (fullName.length < 2) fields.fullName = "Enter your full name, at least 2 characters";
  if (newPassword && newPassword.length < 8) fields.newPassword = "Use at least 8 characters, or leave it empty";
  if (Object.keys(fields).length) throw new FormError(fields);
  return { fullName, ...(newPassword ? { newPassword } : {}) };
}

// ── frames ────────────────────────────────────────────────────────────────────

const BUY = { price: 150, serviceFee: 12, total: 162, pct: 8, seller: "Ivy T." };

function Frame({ label, children, id }: { label: string; children: ReactNode; id: string }) {
  return (
    <div className="flex flex-col gap-sp-2" data-frame={id}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

function ConfirmFrame({ id, label, preview, tone, title, confirmLabel, body }: { id: string; label: string; preview?: ModalPreview; tone?: "default" | "danger"; title: string; confirmLabel: string; body: ReactNode }) {
  return (
    <Frame id={id} label={label}>
      <ConfirmDialog open onClose={noop} onConfirm={noop} placement="inline" preview={preview} tone={tone} title={title} confirmLabel={confirmLabel}>
        {body}
      </ConfirmDialog>
    </Frame>
  );
}

function FormFrame({ id, label, preview, long }: { id: string; label: string; preview?: ModalPreview; long?: boolean }) {
  if (long) {
    return (
      <Frame id={id} label={label}>
        <FormDialog
          open
          onClose={noop}
          onSubmit={noop}
          placement="inline"
          title="Rate your seller"
          description="Your rating shows on Ivy T.'s listings. Say what the item and the pickup were like."
          submitLabel="Post review"
        >
          {({ fieldErrors }) => (
            <>
              <RatingInput legend="How was it?" name="rating" defaultValue={4} error={fieldErrors.rating} />
              <TextArea name="comment" label="Comment" optional rows={5} defaultValue="Exactly as listed, the jacket was clean and the locker opened first try." />
              <TextField name="item" label="Item" defaultValue="Denim jacket, size M" readOnly />
            </>
          )}
        </FormDialog>
      </Frame>
    );
  }
  return (
    <Frame id={id} label={label}>
      <FormDialog open onClose={noop} onSubmit={noop} placement="inline" preview={preview} title="Edit profile" submitLabel="Save changes">
        {({ fieldErrors }) => <ProfileFields fieldErrors={fieldErrors} name={preview?.fieldErrors?.fullName ? "A" : "Ana Reyes"} password={preview?.fieldErrors?.newPassword ? "short" : ""} />}
      </FormDialog>
    </Frame>
  );
}

// ── the real thing, with no API ───────────────────────────────────────────────

function Demos() {
  const [confirm, setConfirm] = useState(false);
  const [form, setForm] = useState(false);
  return (
    <div className="flex flex-wrap gap-sp-3">
      <Button variant="outline" onClick={() => setConfirm(true)} data-demo-open="confirm">
        Open the confirm
      </Button>
      <Button variant="outline" onClick={() => setForm(true)} data-demo-open="form">
        Open the form
      </Button>
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} onConfirm={noop} title="Buy this item?" confirmLabel={`Pay ${formatPeso(BUY.total)}`} data-demo="confirm">
        <BuyBody {...BUY} />
      </ConfirmDialog>
      <FormDialog open={form} onClose={() => setForm(false)} onSubmit={(f) => void readProfile(f)} title="Edit profile" submitLabel="Save changes" data-demo="form">
        {({ fieldErrors }) => <ProfileFields fieldErrors={fieldErrors} name="Ana Reyes" />}
      </FormDialog>
    </div>
  );
}

// ── live ──────────────────────────────────────────────────────────────────────

function LiveBuy({ itemId }: { itemId: string }) {
  const [item, setItem] = useState<ApiItem | null>(null);
  const [open, setOpen] = useState(false);
  const [orderId, setOrderId] = useState("");
  useEffect(() => {
    itemsApi.getById(itemId).then((r) => setItem(r.item), () => setItem(null));
  }, [itemId]);
  if (!item) return <p className="type-body-sm text-paper-11">Reading the item…</p>;
  const parts = partsOf(item);
  return (
    <div className="flex flex-col items-start gap-sp-3" data-live-buy={item.id}>
      <Button onClick={() => setOpen(true)} data-live-open="buy">
        Buy {item.title}
      </Button>
      {orderId && (
        <p className="type-body-sm" data-live-result={orderId}>
          Bought: order {orderId}
        </p>
      )}
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Buy this item?"
        confirmLabel={`Pay ${formatPeso(parts.total)}`}
        onConfirm={async () => {
          const { order } = await ordersApi.create(item.id);
          setOrderId(order.id);
        }}
        data-live-dialog="buy"
      >
        <BuyBody {...parts} seller={item.seller?.fullName} />
      </ConfirmDialog>
    </div>
  );
}

function LiveProfile() {
  const { user, loading, refreshUser } = useAuth();
  const [open, setOpen] = useState(false);
  if (loading) return <p className="type-body-sm text-paper-11">Reading who is signed in…</p>;
  if (!user) return <p className="type-body-sm" data-live-profile="out">Nobody is signed in.</p>;
  return (
    <div className="flex flex-col items-start gap-sp-3" data-live-profile="in">
      <p className="type-body" data-live-name={user.fullName}>
        {user.fullName}
      </p>
      <Button variant="outline" onClick={() => setOpen(true)} data-live-open="profile">
        Edit profile
      </Button>
      <FormDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Edit profile"
        submitLabel="Save changes"
        onSubmit={async (form) => {
          await usersApi.updateMe(readProfile(form));
          await refreshUser();
        }}
        data-live-dialog="profile"
      >
        {({ fieldErrors }) => <ProfileFields fieldErrors={fieldErrors} name={user.fullName} />}
      </FormDialog>
    </div>
  );
}

// ── page ──────────────────────────────────────────────────────────────────────

export default function ModalHarness() {
  const [live, setLive] = useState<{ kind: string; item: string } | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("live")) setLive({ kind: q.get("live")!, item: q.get("item") ?? "" });
  }, []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop components</p>
        <h1 className="type-title-1 mb-sp-3">Modals</h1>
        <p className="type-body text-paper-11">
          A confirm asks one question before something that moves money or cannot be undone; a form modal edits a few
          fields without leaving the page. Neither closes on a click outside it.
        </p>
      </header>

      {live && (
        <section aria-labelledby="live" className="mb-sp-8">
          <h2 id="live" className="type-title-2 mb-sp-4">
            Live: the real API
          </h2>
          {live.kind === "buy" && <LiveBuy itemId={live.item} />}
          {live.kind === "profile" && <LiveProfile />}
        </section>
      )}

      <section aria-labelledby="confirm" className="mb-sp-8">
        <h2 id="confirm" className="type-title-2 mb-sp-2">
          Confirm
        </h2>
        <p className="type-body-sm mb-sp-4 max-w-2xl text-paper-11">
          The question, what happens, then Cancel and the action: halves on a phone, at the right from 768.
        </p>
        <div className="grid gap-sp-6 lg:grid-cols-2">
          <ConfirmFrame id="buy" label="a purchase: the price to read before paying" title="Buy this item?" confirmLabel={`Pay ${formatPeso(BUY.total)}`} body={<BuyBody {...BUY} />} />
          <ConfirmFrame id="buy-busy" label="paying: the action spins, nothing else can be pressed" preview={{ busy: true }} title="Buy this item?" confirmLabel={`Pay ${formatPeso(BUY.total)}`} body={<BuyBody {...BUY} />} />
          <ConfirmFrame
            id="buy-refused"
            label="refused by the API: its reason inside, still open"
            preview={{ error: "Insufficient wallet balance" }}
            title="Buy this item?"
            confirmLabel={`Pay ${formatPeso(BUY.total)}`}
            body={<BuyBody {...BUY} />}
          />
          <ConfirmFrame
            id="remove"
            label="a danger action"
            tone="danger"
            title="Remove this listing?"
            confirmLabel="Remove listing"
            body={<p>It leaves Browse now and its locker slot is freed. The slot rental you paid is not refunded.</p>}
          />
        </div>
      </section>

      <section aria-labelledby="form" className="mb-sp-8">
        <h2 id="form" className="type-title-2 mb-sp-2">
          Form
        </h2>
        <p className="type-body-sm mb-sp-4 max-w-2xl text-paper-11">
          A sheet from the bottom on a phone, a dialog from 768. The title and the actions stay; a long body scrolls
          between them.
        </p>
        <div className="grid gap-sp-6 lg:grid-cols-2">
          <FormFrame id="profile" label="filled" />
          <FormFrame id="profile-fields" label="fields refused" preview={{ fieldErrors: { fullName: "Enter your full name, at least 2 characters", newPassword: "Use at least 8 characters, or leave it empty" } }} />
          <FormFrame id="profile-refused" label="no connection: the input stays" preview={{ error: "No connection. Nothing was changed; try again." }} />
          <FormFrame id="profile-busy" label="saving" preview={{ busy: true }} />
          <FormFrame id="review" label="long enough to scroll: the rules show" long />
        </div>
      </section>

      <section aria-labelledby="demo" className="mb-sp-8">
        <h2 id="demo" className="type-title-2 mb-sp-4">
          In the top layer
        </h2>
        <Demos />
      </section>
    </main>
  );
}
