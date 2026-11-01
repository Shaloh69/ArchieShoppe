"use client";

// Reference: design/references/shop/components/toast/
//
// Harness for the shop's toast: every tone, title only and with a detail, with an action beside
// the title or under the detail, the action running, an action that failed and offers Retry, a long
// title; drawn in place. Below them a button that fills the real region (a stack of three, kept
// until closed) over the page and mounts its tab bar. Live: ?live=save&item=<id> saves that item for
// whoever is signed in (POST /api/wishlist/:id) and offers Undo (DELETE /api/wishlist/:id).

import { useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/button/button";
import { TabBar, type NavSession } from "@/components/nav/nav";
import { showToast, Toast, Toaster, ToastStack, toastErrorMessage, type ToastInput, type ToastPreview } from "@/components/toast/toast";
import { itemsApi, wishlistApi, type ApiItem } from "@/lib/api-client";

const noop = () => {};
const SESSION: NavSession = { kind: "in", user: { fullName: "Ana Reyes", role: "BUYER", walletBalance: "1250.00" } };

function Frame({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-sp-2" data-frame={id}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

function One({ id, label, t, preview }: { id: string; label: string; t: ToastInput; preview?: ToastPreview }) {
  return (
    <Frame id={id} label={label}>
      <ToastStack>
        <Toast toast={{ ...t, id }} placement="inline" preview={preview} />
      </ToastStack>
    </Frame>
  );
}

const UNDO = { label: "Undo", run: noop };
const RETRY = { label: "Retry", run: noop };

// ── the real region, with no API ──────────────────────────────────────────────

const STACK: ToastInput[] = [
  { tone: "success", title: "Top-up request sent", detail: "₱500.00 · an admin confirms it after checking GCash.", duration: Infinity },
  { tone: "error", title: "Couldn't save", detail: "No connection. Nothing was changed; try again.", action: RETRY, duration: Infinity },
  { tone: "success", title: "Saved", action: UNDO, duration: Infinity },
];

// ── live ──────────────────────────────────────────────────────────────────────

function LiveSave({ itemId }: { itemId: string }) {
  const [item, setItem] = useState<ApiItem | null>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    itemsApi.getById(itemId).then(
      (r) => setItem(r.item),
      () => setMissing(true),
    );
  }, [itemId]);
  if (!item && !missing) return <p className="type-body-sm text-paper-11">Reading the item…</p>;
  const title = item?.title ?? "this item";

  const save = async () => {
    try {
      const { saved } = await wishlistApi.toggle(itemId);
      if (saved) {
        showToast({
          tone: "success",
          title: "Saved",
          detail: title,
          action: {
            label: "Undo",
            run: async () => {
              await wishlistApi.remove(itemId);
              showToast({ tone: "info", title: "Removed from Saved", detail: title });
            },
          },
        });
      } else {
        showToast({ tone: "info", title: "Removed from Saved", detail: title });
      }
    } catch (e) {
      showToast({ tone: "error", title: "Couldn't save", detail: toastErrorMessage(e), action: { label: "Retry", run: save } });
    }
  };

  return (
    <div className="flex flex-col items-start gap-sp-3" data-live-save={itemId}>
      <Button icon="saved" variant="outline" onClick={save} data-live-open="save">
        Save {title}
      </Button>
    </div>
  );
}

// ── page ──────────────────────────────────────────────────────────────────────

export default function ToastHarness() {
  const [live, setLive] = useState<{ kind: string; item: string } | null>(null);
  // The tab bar comes with the stack: a fixed bar would sit mid-page in a full-page capture.
  const [bar, setBar] = useState(false);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("live")) setLive({ kind: q.get("live")!, item: q.get("item") ?? "" });
  }, []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 pb-[120px] pt-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop components</p>
        <h1 className="type-title-1 mb-sp-3">Toasts</h1>
        <p className="type-body text-paper-11">
          The result of something you just did, at the bottom of the screen: above the tab bar on a phone, at the bottom
          right from 768. At most one action, always a close; it waits while you point at it or tab into it.
        </p>
      </header>

      {live && (
        <section aria-labelledby="live" className="mb-sp-8">
          <h2 id="live" className="type-title-2 mb-sp-4">
            Live: the real API
          </h2>
          {live.kind === "save" && <LiveSave itemId={live.item} />}
        </section>
      )}

      <section aria-labelledby="tones" className="mb-sp-8">
        <h2 id="tones" className="type-title-2 mb-sp-2">
          Tones
        </h2>
        <p className="type-body-sm mb-sp-4 max-w-2xl text-paper-11">The glyph carries the tone; the words stay in ink.</p>
        <div className="grid gap-sp-6 md:grid-cols-2">
          <One id="success" label="success" t={{ tone: "success", title: "Listing published" }} />
          <One id="error" label="error" t={{ tone: "error", title: "Couldn't send your top-up request" }} />
          <One id="warning" label="warning" t={{ tone: "warning", title: "Your locker rental ends tomorrow" }} />
          <One id="info" label="info" t={{ tone: "info", title: "Removed from Saved" }} />
        </div>
      </section>

      <section aria-labelledby="shapes" className="mb-sp-8">
        <h2 id="shapes" className="type-title-2 mb-sp-2">
          Shapes
        </h2>
        <p className="type-body-sm mb-sp-4 max-w-2xl text-paper-11">
          One line with the action at its right; with a detail the action drops under the text.
        </p>
        <div className="grid gap-sp-6 md:grid-cols-2">
          <One id="undo" label="an action beside the title" t={{ tone: "success", title: "Saved", action: UNDO }} />
          <One id="detail" label="a detail line" t={{ tone: "success", title: "Top-up request sent", detail: "₱500.00 · an admin confirms it after checking GCash." }} />
          <One id="detail-action" label="a detail and an action" t={{ tone: "success", title: "Saved", detail: "Denim jacket, size M", action: UNDO }} />
          <One
            id="long"
            label="a long title wraps"
            t={{ tone: "warning", title: "Your item has been in locker 4 for 13 days; collect it or extend the rental before Friday" }}
          />
        </div>
      </section>

      <section aria-labelledby="action" className="mb-sp-8">
        <h2 id="action" className="type-title-2 mb-sp-2">
          The action
        </h2>
        <p className="type-body-sm mb-sp-4 max-w-2xl text-paper-11">
          While it runs the close waits; if it fails the toast says why and offers Retry.
        </p>
        <div className="grid gap-sp-6 md:grid-cols-2">
          <One id="busy" label="running" t={{ tone: "success", title: "Saved", detail: "Denim jacket, size M", action: UNDO }} preview={{ busy: true }} />
          <One id="failed" label="failed: Retry" t={{ tone: "error", title: "Undo failed", detail: "No connection. Nothing was changed; try again.", action: RETRY }} />
        </div>
      </section>

      <section aria-labelledby="region" className="mb-sp-8">
        <h2 id="region" className="type-title-2 mb-sp-4">
          On the page
        </h2>
        <Button variant="outline" onClick={() => {
            setBar(true);
            STACK.forEach((t) => showToast(t));
          }} data-demo-open="stack">
          Show three toasts
        </Button>
      </section>

      <Toaster />
      {bar && <TabBar session={SESSION} pathname="/browse" />}
    </main>
  );
}
