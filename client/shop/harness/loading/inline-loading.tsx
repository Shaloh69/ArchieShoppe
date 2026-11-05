"use client";

// Reference: design/references/loading/inline-loading/
//
// Harness for short actions said in place. Frames: AsyncButton idle / busy / done / failed (primary and outline), and
// InlineStatus saving / saved / failed / idle. Live: ?live=save&item=<id> saves a real listed item to the signed-in
// user's wishlist with AsyncButton, and again with an InlineStatus line.

import { useCallback, useEffect, useState, type ReactNode } from "react";

import { AsyncButton, InlineStatus, useAsyncAction, type AsyncState } from "@/components/inline-loading/inline-loading";
import { Button } from "@/components/button/button";
import { useAuth } from "@/contexts/auth-context";
import { wishlistApi } from "@/lib/api-client";

const noop = () => Promise.resolve();
const REASON = "Item not found";

function Frame({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-24 flex-col items-start gap-sp-2" data-frame={id}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

function LiveSave({ item }: { item: string }) {
  const { user, loading } = useAuth();
  const [saved, setSaved] = useState(false);
  const save = useCallback(() => wishlistApi.toggle(item), [item]);
  const line = useAsyncAction(save, (r: { saved: boolean }) => setSaved(r.saved));
  if (loading) return <p>Reading who is signed in…</p>;
  if (!user) return <p data-live-out="">Sign in first.</p>;
  return (
    <div className="flex flex-col gap-sp-6" data-live-save="">
      <AsyncButton run={save} doneLabel={saved ? "Saved" : "Removed"} onDone={(r: { saved: boolean }) => setSaved(r.saved)} data-live-button="">
        {saved ? "Remove from saved" : "Save item"}
      </AsyncButton>
      <div className="flex flex-col items-start gap-sp-2" data-live-line="">
        <Button variant="outline" size="sm" onClick={() => void line.trigger()} data-live-line-button="">
          {saved ? "Remove (line)" : "Save (line)"}
        </Button>
        <InlineStatus state={line.state} reason={line.reason} saved={saved ? "Saved" : "Removed"} />
      </div>
      <p className="type-caption text-paper-11" data-live-saved={String(saved)}>
        {saved ? "This item is in your saved list." : "Not saved."}
      </p>
    </div>
  );
}

export default function InlineLoadingHarness() {
  const [q, setQ] = useState<{ live: string | null; item: string } | undefined>(undefined);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    setQ({ live: p.get("live"), item: p.get("item") ?? "" });
  }, []);

  const states: AsyncState[] = ["idle", "busy", "done", "failed"];
  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop loading</p>
        <h1 className="type-title-1 mb-sp-3">Button and inline</h1>
        <p className="type-body text-paper-11">A short action says it is working where it is, then says how it went in the same place.</p>
      </header>
      {q === undefined ? null : q.live === "save" ? (
        <LiveSave item={q.item} />
      ) : (
        <div className="flex flex-col gap-sp-8">
          <section aria-labelledby="buttons">
            <h2 id="buttons" className="type-title-3 mb-sp-4">On the button</h2>
            <div className="grid grid-cols-2 gap-sp-5 md:grid-cols-4">
              {states.map((s) => (
                <Frame key={s} id={`button-${s}`} label={s}>
                  <AsyncButton run={noop} doneLabel="Saved" preview={{ state: s, reason: REASON }}>
                    Save item
                  </AsyncButton>
                </Frame>
              ))}
              {states.map((s) => (
                <Frame key={`o-${s}`} id={`outline-${s}`} label={`outline, ${s}`}>
                  <AsyncButton run={noop} doneLabel="Marked read" variant="outline" size="sm" preview={{ state: s, reason: "You're offline. Nothing was changed." }}>
                    Mark as read
                  </AsyncButton>
                </Frame>
              ))}
            </div>
          </section>
          <section aria-labelledby="line">
            <h2 id="line" className="type-title-3 mb-sp-4">On a line</h2>
            <div className="grid grid-cols-2 gap-sp-5 md:grid-cols-4">
              {states.map((s) => (
                <Frame key={s} id={`line-${s}`} label={s}>
                  <div className="surface-raised w-full rounded-card px-sp-4 py-sp-3">
                    <InlineStatus state={s} reason={REASON} />
                  </div>
                </Frame>
              ))}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
