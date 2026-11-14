"use client";

// Reference: design/references/pages/shop-auth-login/ (also used by register and forgot).
//
// The page frame for the sign-in family: a slim bar with the wordmark, then two panes. The form pane holds the task; the
// shelf pane shows the shop as it is right now (items listed, free lockers, the fee), read from the API, with the mascot.

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";

import { Icon } from "@/components/icon/icon";
import { Mascot, type MascotPose } from "@/components/mascot/mascot";
import { Bone, SkeletonGroup } from "@/components/skeleton/skeleton";
import { configApi, itemsApi, lockersApi } from "@/lib/api-client";

import "./auth-shell.css";

interface Shelf {
  items: number;
  free: number;
  total: number;
  feePct: number;
}

function useShelf() {
  const [shelf, setShelf] = useState<Shelf | null | "failed">(null);
  useEffect(() => {
    let live = true;
    Promise.all([itemsApi.summary(), lockersApi.all(), configApi.platformFee()]).then(
      ([s, l, f]) => live && setShelf({ items: s.total, free: l.slots.filter((x) => x.status === "EMPTY" && !x.rented).length, total: l.slots.length, feePct: f.feePct }),
      () => live && setShelf("failed"),
    );
    return () => {
      live = false;
    };
  }, []);
  return shelf;
}

export function ShelfPane({ pose = "wave", line }: { pose?: MascotPose; line: ReactNode }) {
  const shelf = useShelf();
  return (
    <aside className="auth-shelf" aria-label="The shop right now" data-auth-shelf={shelf === null ? "loading" : shelf === "failed" ? "failed" : "ready"}>
      <Mascot pose={pose} size="lg" />
      <p className="type-title-3 auth-shelf-line">{line}</p>
      {shelf === null ? (
        <SkeletonGroup label="Loading the shop numbers">
          <Bone shape="block" h="5rem" />
        </SkeletonGroup>
      ) : shelf === "failed" ? null : (
        <dl className="auth-facts">
          <div data-auth-fact="items">
            <dt className="type-body-sm text-paper-11">Items listed now</dt>
            <dd className="type-title-2 tnum">{shelf.items}</dd>
          </div>
          <div data-auth-fact="lockers">
            <dt className="type-body-sm text-paper-11">Lockers free</dt>
            <dd className="type-title-2 tnum">
              {shelf.free}/{shelf.total}
            </dd>
          </div>
          <div data-auth-fact="fee">
            <dt className="type-body-sm text-paper-11">Service fee, paid by the buyer</dt>
            <dd className="type-title-2 tnum">{shelf.feePct}%</dd>
          </div>
        </dl>
      )}
      <ul className="auth-promises type-body-sm">
        <li>
          <Icon name="locker" size="sm" /> Pick up from a locker on campus, no meet-ups.
        </li>
        <li>
          <Icon name="wallet" size="sm" /> Pay from your wallet, topped up by GCash.
        </li>
        <li>
          <Icon name="photographed" size="sm" /> Every item is photographed on drop-off.
        </li>
      </ul>
    </aside>
  );
}

export function AuthShell({ children, pose, line, name }: { children: ReactNode; pose?: MascotPose; line: ReactNode; name: string }) {
  return (
    <div className="auth-page" data-auth-page={name}>
      <header className="auth-bar">
        <Link href="/" className="site-wordmark" aria-label="UniThrift, home">
          <span className="site-wordmark-mark" aria-hidden>
            <Icon name="locker" size="sm" weight="bold" />
          </span>
          <span className="site-wordmark-text" aria-hidden>
            UniThrift
          </span>
        </Link>
        <Link href="/browse" className="auth-bar-link type-body-sm">
          Browse the shop
        </Link>
      </header>
      <main className="auth-grid">
        <section className="auth-pane surface-raised">{children}</section>
        <ShelfPane pose={pose} line={line} />
      </main>
    </div>
  );
}
