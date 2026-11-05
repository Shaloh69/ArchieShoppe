"use client";

// Reference: design/references/pages/shop-error/ and shop-not-found/ (reuse the shop-home pair, owner 2026-11-05) and the gated
// template items components/state-block, sprites/mascot, elements/button, text-input.
//
// The two pages nobody plans for. Not found: the address that failed, a search that goes to Browse, the way back. Error: what
// happened in one honest sentence, Retry, a reference to quote, and the way home. A stale-bundle error reloads itself once.

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Button, ButtonLink } from "@/components/button/button";
import { Mascot } from "@/components/mascot/mascot";
import { SearchField } from "@/components/text-field/text-field";

import "./shop-error.css";

function Frame({ pose, children, state }: { pose: "search" | "oops"; children: React.ReactNode; state: string }) {
  return (
    <main className="oops" id="main" data-oops-ready="ready" data-oops={state}>
      <a href="/" className="oops-brand type-title-3" aria-label="UniThrift home">
        UniThrift
      </a>
      <div className="oops-body">
        <Mascot pose={pose} size="lg" />
        {children}
      </div>
    </main>
  );
}

export function ShopNotFound({ path }: { path?: string }) {
  const here = usePathname();
  const router = useRouter();
  const [q, setQ] = useState("");
  const shown = path ?? here;
  return (
    <Frame pose="search" state="not-found">
      <h1 className="type-title-1">This page is not on the shelf</h1>
      <p className="type-body text-paper-11 oops-text">The link is broken or the page has moved. Nothing on your account was affected.</p>
      <p className="oops-path type-body-sm tnum" data-oops-path={shown}>
        {shown}
      </p>
      <form
        className="oops-search"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          router.push(q.trim() ? `/browse?search=${encodeURIComponent(q.trim())}` : "/browse");
        }}
      >
        <SearchField label="Search the shop" labelHidden placeholder="Search jackets, calculators, shoes…" value={q} onChange={(e) => setQ(e.target.value)} />
        <Button type="submit" data-oops-search="">
          Search
        </Button>
      </form>
      <div className="oops-actions">
        <ButtonLink href="/browse" data-oops-browse="">
          Browse listings
        </ButtonLink>
        <ButtonLink href="/" variant="secondary" data-oops-home="">
          Go home
        </ButtonLink>
      </div>
    </Frame>
  );
}

const isChunkError = (e: Error) => e.name === "ChunkLoadError" || !!e.message?.includes("Loading chunk") || !!e.message?.includes("Failed to fetch dynamically imported module");

export function ShopError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const chunk = isChunkError(error);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    console.error(error);
    if (chunk) {
      // A new version was deployed under an open tab: reload once.
      if (!sessionStorage.getItem("chunk_reload")) {
        sessionStorage.setItem("chunk_reload", "1");
        window.location.assign(window.location.href);
      }
    } else {
      sessionStorage.removeItem("chunk_reload");
    }
  }, [error, chunk]);

  const retry = () => {
    setBusy(true);
    if (chunk) {
      sessionStorage.removeItem("chunk_reload");
      window.location.assign(window.location.href);
    } else reset();
  };

  return (
    <Frame pose="oops" state={chunk ? "update" : "error"}>
      <h1 className="type-title-1">{chunk ? "A new version is ready" : "Something went wrong"}</h1>
      <p className="type-body text-paper-11 oops-text">
        {chunk ? "UniThrift was updated while this page was open. Reload to get the latest." : "The page hit an unexpected problem. Your account and wallet are unaffected."}
      </p>
      {!chunk && error.digest && (
        <p className="oops-path type-body-sm tnum" data-oops-ref={error.digest}>
          Reference {error.digest}
        </p>
      )}
      <div className="oops-actions">
        <Button onClick={retry} loading={busy} data-oops-retry="">
          {chunk ? "Reload page" : "Try again"}
        </Button>
        {!chunk && (
          <ButtonLink href="/" variant="secondary" data-oops-home="">
            Go home
          </ButtonLink>
        )}
      </div>
      {!chunk && error.message && (
        <details className="oops-details">
          <summary className="type-body-sm">Details for support</summary>
          <pre className="type-body-sm" data-oops-message="">
            {error.message}
          </pre>
        </details>
      )}
    </Frame>
  );
}
