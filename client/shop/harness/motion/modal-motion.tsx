"use client";

// Reference: design/references/motion/modal-motion/
//
// Harness for modal motion. Frames (drawn in place): a confirm at rest and held halfway out; a form at rest and held halfway
// out (a bottom sheet at 390). Live: ?live=modals opens the real ConfirmDialog and FormDialog in the top layer.

import { useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/button/button";
import { ConfirmDialog, FormDialog } from "@/components/modal/modal";
import { TextField } from "@/components/text-field/text-field";

const noop = () => {};

function Frame({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-sp-2" data-frame={id}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

function Confirm({ frozen, open = true, onClose = noop, live }: { frozen?: boolean; open?: boolean; onClose?: () => void; live?: boolean }) {
  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      title="Remove from Saved?"
      confirmLabel="Remove"
      onConfirm={onClose}
      placement={live ? "modal" : "inline"}
      {...(frozen ? { "data-frozen-out": "" } : {})}
      {...(live ? { "data-live-confirm": "" } : {})}
    >
      Denim jacket, size M will no longer be in your Saved list.
    </ConfirmDialog>
  );
}

function Form({ frozen, open = true, onClose = noop, live }: { frozen?: boolean; open?: boolean; onClose?: () => void; live?: boolean }) {
  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title="Edit your name"
      description="This is the name sellers and buyers see."
      submitLabel="Save"
      onSubmit={onClose}
      placement={live ? "modal" : "inline"}
      {...(frozen ? { "data-frozen-out": "" } : {})}
      {...(live ? { "data-live-form": "" } : {})}
    >
      {() => <TextField label="Full name" name="fullName" defaultValue="Ana Reyes" />}
    </FormDialog>
  );
}

function Live() {
  const [which, setWhich] = useState<"confirm" | "form" | null>(null);
  return (
    <div className="flex gap-sp-3" data-live-modals="">
      <Button onClick={() => setWhich("confirm")} data-open="confirm">
        Remove item
      </Button>
      <Button variant="outline" onClick={() => setWhich("form")} data-open="form">
        Edit name
      </Button>
      <Confirm live open={which === "confirm"} onClose={() => setWhich(null)} />
      <Form live open={which === "form"} onClose={() => setWhich(null)} />
    </div>
  );
}

export default function ModalMotionHarness() {
  const [live, setLive] = useState<string | null | undefined>(undefined);
  useEffect(() => setLive(new URLSearchParams(window.location.search).get("live")), []);
  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop motion</p>
        <h1 className="type-title-1 mb-sp-3">Modal in and out</h1>
        <p className="type-body text-paper-11">A dialog leaves the way it came, quicker; on a phone the sheet slides back down.</p>
      </header>
      {live === undefined ? null : live === "modals" ? (
        <Live />
      ) : (
        <div className="grid gap-sp-6 md:grid-cols-2">
          <Frame id="confirm-rest" label="Confirm, open">
            <Confirm />
          </Frame>
          <Frame id="confirm-out" label="Confirm, halfway out (70 ms, held)">
            <Confirm frozen />
          </Frame>
          <Frame id="form-rest" label="Form, open (a sheet on a phone)">
            <Form />
          </Frame>
          <Frame id="form-out" label="Form, halfway out (held)">
            <Form frozen />
          </Frame>
        </div>
      )}
    </main>
  );
}
