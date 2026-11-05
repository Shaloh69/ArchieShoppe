"use client";

// Reference: design/references/motion/wishlist-toggle/
//
// Harness for the save moment. Frames: the heart at rest (outline, filled), and the save moment drawn still at four
// points of its timeline (0, 120, 240, 420 ms) so the sequence can be read in one capture. Live: ?live=item&item=<id> is
// the real ItemCard for a real item, its heart toggling the signed-in user's real wishlist.

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

import { Icon } from "@/components/icon/icon";
import { ItemCard } from "@/components/item-card/item-card";
import { Toaster } from "@/components/toast/toast";
import { useAuth } from "@/contexts/auth-context";
import { itemsApi, type ApiItem } from "@/lib/api-client";

function Frame({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-sp-2" data-frame={id}>
      {children}
      <span className="type-caption text-paper-11">{label}</span>
    </div>
  );
}

/** One still point of the save moment: disc scale/opacity, heart scale, dot distance/opacity. */
function Still({ disc, discO, heart, dots, dotsO, filled }: { disc: number; discO: number; heart: number; dots: number; dotsO: number; filled: boolean }) {
  const d = dots;
  const k = Math.round(d * 0.7);
  const shadow = `0 -${d}px var(--color-tag-9), ${d}px 0 var(--color-critical-9), 0 ${d}px var(--color-tag-9), -${d}px 0 var(--color-critical-9), ${k}px -${k}px var(--color-critical-9), ${k}px ${k}px var(--color-tag-9), -${k}px ${k}px var(--color-critical-9), -${k}px -${k}px var(--color-tag-9)`;
  return (
    <span className="relative inline-grid size-11 place-items-center" style={{ color: filled ? "var(--color-critical-9)" : "var(--color-paper-12)" }}>
      <span className="absolute size-8 rounded-pill" style={{ background: "var(--color-critical-9)", opacity: discO, transform: `scale(${disc})` } as CSSProperties} />
      <span className="absolute size-[3px] rounded-pill" style={{ boxShadow: shadow, opacity: dotsO }} />
      <span className="relative" style={{ transform: `scale(${heart})` }}>
        <Icon name="saved" size="sm" selected={filled} />
      </span>
    </span>
  );
}

function LiveItem({ id }: { id: string }) {
  const { loading } = useAuth();
  const [item, setItem] = useState<ApiItem | null>(null);
  const [failed, setFailed] = useState(false);
  // after the session read, so the request carries the token and the API answers isSaved for this user
  useEffect(() => {
    if (loading) return;
    itemsApi.getById(id).then((r) => setItem(r.item), () => setFailed(true));
  }, [id, loading]);
  if (loading || (!item && !failed)) return <p>Loading the item…</p>;
  if (failed || !item) return <p data-live-failed="">That item did not load.</p>;
  return (
    <div className="max-w-xs" data-live-item={item.id}>
      <ItemCard item={item} />
      <Toaster />
    </div>
  );
}

export default function WishlistToggleHarness() {
  const [q, setQ] = useState<{ live: string | null; item: string } | undefined>(undefined);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    setQ({ live: p.get("live"), item: p.get("item") ?? "" });
  }, []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop motion</p>
        <h1 className="type-title-1 mb-sp-3">Save an item</h1>
        <p className="type-body text-paper-11">The heart celebrates only after the shop has really saved it; unsaving is a small, quiet step back.</p>
      </header>
      {q === undefined ? null : q.live === "item" ? (
        <LiveItem id={q.item} />
      ) : (
        <div className="flex flex-col gap-sp-8">
          <section aria-labelledby="rest">
            <h2 id="rest" className="type-title-3 mb-sp-4">At rest</h2>
            <div className="flex gap-sp-6">
              <Frame id="rest-off" label="Not saved">
                <Still disc={0.2} discO={0} heart={1} dots={6} dotsO={0} filled={false} />
              </Frame>
              <Frame id="rest-on" label="Saved">
                <Still disc={0.2} discO={0} heart={1} dots={6} dotsO={0} filled />
              </Frame>
            </div>
          </section>
          <section aria-labelledby="moment">
            <h2 id="moment" className="type-title-3 mb-sp-4">The save moment, drawn still</h2>
            <div className="flex flex-wrap gap-sp-6">
              <Frame id="t0" label="0 ms">
                <Still disc={0.2} discO={0.55} heart={0.8} dots={6} dotsO={0} filled />
              </Frame>
              <Frame id="t120" label="120 ms">
                <Still disc={0.7} discO={0.4} heart={1.1} dots={8} dotsO={0.9} filled />
              </Frame>
              <Frame id="t240" label="240 ms">
                <Still disc={1} discO={0.15} heart={1.15} dots={12} dotsO={0.55} filled />
              </Frame>
              <Frame id="t420" label="420 ms">
                <Still disc={1.05} discO={0} heart={1} dots={16} dotsO={0} filled />
              </Frame>
              <Frame id="unsave" label="unsave, 0 ms">
                <Still disc={0.2} discO={0} heart={1.1} dots={6} dotsO={0} filled={false} />
              </Frame>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
