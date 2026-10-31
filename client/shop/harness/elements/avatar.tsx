"use client";

// Reference: design/references/shop/elements/avatar/
//
// The shop's avatar on its own (Phase 5D): every size with a photo, two initials, one initial and
// the figure, soft and self (Radix sizes, fallback and high contrast, refs 01-03); each state
// (none, loading, loaded, broken, nameless, busy); stacks of 2, 3, 5 and a paged 12 on each paper
// (shadcn's group, ref-04); person lines (Radix card, ref-05) with a long name at phone width; and
// the avatar carried by a control (the nav's account button, the profile's "Change photo"). Live
// cells read the real API: ?live=me (the signed-in account: upload, a broken photo, a rename) and
// ?live=seller&item=<id> (a seller and their reviewers); the works spec drives both.
import { useCallback, useEffect, useRef, useState } from "react";

import { Avatar, AvatarFrame, AvatarStack, initials, PersonLine, type AvatarSize, type Person } from "@/components/avatar/avatar";
import { Button } from "@/components/button/button";
import { Icon } from "@/components/icon/icon";
import { authApi, itemsApi, reviewsApi, silentRefresh, usersApi, type ApiItem, type ApiReview, type ApiUser } from "@/lib/api-client";

const DIR = "/harness/avatar";
const SIZES: AvatarSize[] = ["xs", "sm", "md", "lg", "xl"];

// Frozen people, shaped like the local DB's names ("Karl C.") and a real long one.
const PEOPLE: Person[] = [
  { id: "p1", fullName: "Ana Villanueva" },
  { id: "p2", fullName: "Karl C.", avatarUrl: `${DIR}/portrait-warm.jpg` },
  { id: "p3", fullName: "Rhea V." },
  { id: "p4", fullName: "Paolo Sarmiento" },
  { id: "p5", fullName: "Jhoana S." },
  { id: "p6", fullName: "Miguel C." },
  { id: "p7", fullName: "Ivy T." },
  { id: "p8", fullName: "Dane R." },
  { id: "p9", fullName: "Trisha T." },
  { id: "p10", fullName: "Ana L." },
  { id: "p11", fullName: "Miguel R." },
  { id: "p12", fullName: "Karl D." },
];

const PAPERS = [
  ["paper-1", "bg-paper-1"],
  ["paper-2", "bg-paper-2"],
  ["paper-3", "bg-paper-3"],
] as const;

const ACCEPT = ["image/jpeg", "image/png", "image/webp"];

// ── live cells ────────────────────────────────────────────────────────────────

function useSignedIn() {
  const [state, setState] = useState<"signing-in" | "signed-out" | "ready">("signing-in");
  useEffect(() => {
    silentRefresh().then((ok) => setState(ok ? "ready" : "signed-out"));
  }, []);
  return state;
}

/** The profile's photo control: the avatar is the picture, the button around it changes it. */
function ChangePhoto({ user, busy, onPick, ...data }: { user: Person; busy: boolean; onPick: (file: File) => void; [d: `data-${string}`]: string | undefined }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        {...data}
        type="button"
        disabled={busy}
        onClick={() => input.current?.click()}
        aria-label={`Change photo, ${user.fullName}`}
        // Hover and press are a paper halo around the circle (the account button's hover circle, grown
        // to fit), never a filter on the photo or the letters.
        className="group relative inline-flex rounded-pill outline-none transition-shadow hover:shadow-[0_0_0_4px_var(--color-paper-4)] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-paper-12 active:shadow-[0_0_0_4px_var(--color-paper-5)] disabled:cursor-progress disabled:shadow-none"
      >
        <Avatar name={user.fullName} src={user.avatarUrl} size="xl" self busy={busy} />
        <span
          aria-hidden
          className="absolute -right-0.5 -bottom-0.5 inline-flex size-9 items-center justify-center rounded-pill bg-paper-1 text-paper-12 shadow-[0_0_0_1px_var(--color-paper-6)] group-hover:bg-paper-3 group-disabled:text-paper-9"
        >
          <Icon name="photographed" size="sm" />
        </span>
      </button>
      <input
        ref={input}
        type="file"
        accept={ACCEPT.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        data-live-file=""
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onPick(file);
        }}
      />
    </>
  );
}

function LiveMe() {
  const auth = useSignedIn();
  const [user, setUser] = useState<ApiUser | null>(null);
  const [reads, setReads] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "error" | "done"; text: string } | null>(null);
  const [posts, setPosts] = useState(0);

  const read = useCallback(async () => {
    const { user } = await authApi.me();
    setUser(user);
    setReads((n) => n + 1);
  }, []);

  useEffect(() => {
    if (auth === "ready") read();
  }, [auth, read]);

  const pick = async (file: File) => {
    if (!ACCEPT.includes(file.type)) {
      setMessage({ tone: "error", text: "Choose a JPG, PNG or WebP photo." });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const form = new FormData();
      form.append("avatar", file);
      setPosts((n) => n + 1);
      const { user } = await usersApi.uploadAvatar(form);
      setUser(user);
      setMessage({ tone: "done", text: "Photo updated." });
    } catch (err) {
      setMessage({ tone: "error", text: err instanceof Error ? err.message : "The photo did not upload." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      className="surface-raised rounded-card flex flex-col gap-sp-4 p-sp-5"
      data-live-me={auth === "ready" && reads > 0 ? "ready" : auth}
      data-live-reads={reads}
      data-live-posts={posts}
    >
      {user && (
        <>
          <div className="flex flex-wrap items-center gap-sp-5">
            <ChangePhoto user={user} busy={busy} onPick={pick} data-live-change="" />
            <PersonLine person={user} detail={user.email} self data-live-person="" />
          </div>
          <p role="status" className={`type-body-sm min-h-5 ${message?.tone === "error" ? "text-critical-11" : "text-paper-11"}`} data-live-message={message?.tone}>
            {message?.text}
          </p>
          <div>
            <Button size="sm" variant="outline" onClick={read} data-live-reread="">
              Check again
            </Button>
          </div>
        </>
      )}
    </section>
  );
}

function LiveSeller({ itemId }: { itemId: string }) {
  const [item, setItem] = useState<ApiItem | null>(null);
  const [reviews, setReviews] = useState<{ reviews: ApiReview[]; avgRating: number; totalReviews: number } | null>(null);

  useEffect(() => {
    (async () => {
      const { item } = await itemsApi.getById(itemId);
      setItem(item);
      if (item.seller) setReviews(await reviewsApi.bySeller(item.seller.id));
    })();
  }, [itemId]);

  const seller = item?.seller;
  return (
    <section className="surface-raised rounded-card flex flex-col gap-sp-4 p-sp-5" data-live-seller={seller && reviews ? "ready" : "reading"}>
      {seller && reviews && (
        <>
          <p className="type-caption text-paper-11">Sold by</p>
          <PersonLine
            person={seller}
            detail={
              reviews.totalReviews > 0 ? (
                <span className="tabular-nums" data-live-detail="">
                  {reviews.avgRating.toFixed(1)} ★ · {reviews.totalReviews} {reviews.totalReviews === 1 ? "review" : "reviews"}
                </span>
              ) : (
                <span data-live-detail="">No reviews yet</span>
              )
            }
            data-live-person=""
          />
          {reviews.totalReviews > 0 && (
            <AvatarStack
              label="Reviewed by"
              people={reviews.reviews.map((r) => r.reviewer ?? { fullName: "" })}
              total={reviews.totalReviews}
              data-live-stack=""
            />
          )}
        </>
      )}
    </section>
  );
}

// ── the harness ───────────────────────────────────────────────────────────────

function Section({ id, title, intro, children }: { id: string; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="mb-sp-8">
      <h2 id={id} className="type-title-2 mb-sp-2">
        {title}
      </h2>
      {intro && <p className="type-body-sm mb-sp-4 max-w-2xl text-paper-11">{intro}</p>}
      {children}
    </section>
  );
}

function StateCell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-sp-2" data-state-cell={label}>
      {children}
      <span className="type-caption text-paper-11">{label}</span>
    </div>
  );
}

export default function AvatarHarness() {
  const [live, setLive] = useState<{ kind: string | null; item: string | null }>({ kind: null, item: null });
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setLive({ kind: q.get("live"), item: q.get("item") });
    // The works spec runs every name in the DB through the real function.
    (window as unknown as { __avatarInitials: typeof initials }).__avatarInitials = initials;
  }, []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop elements</p>
        <h1 className="type-title-1 mb-sp-3">Avatars</h1>
        <p className="type-body text-paper-11">
          A person&apos;s photo in a circle, or their initials on a manila name tag when there is none. Your own is
          ink, so you find yourself in a list at a glance.
        </p>
      </header>

      {live.kind && (
        <section aria-labelledby="live" className="mb-sp-8 max-w-2xl">
          <h2 id="live" className="type-title-2 mb-sp-4">Live: the real API</h2>
          {live.kind === "me" && <LiveMe />}
          {live.kind === "seller" && live.item && <LiveSeller itemId={live.item} />}
        </section>
      )}

      <Section id="sizes" title="Sizes" intro="24, 32, 40, 64 and 96: dense rows, the nav, a seller line, a profile card, the profile header.">
        <div className="surface-raised rounded-card flex flex-col gap-sp-5 p-sp-5">
          {[
            ["photo", PEOPLE[1]],
            ["two initials", PEOPLE[0]],
            ["one initial", { fullName: "Admin" }],
            ["no letters", { fullName: "  " }],
          ].map(([what, person]) => (
            <div key={what as string} className="flex flex-wrap items-center gap-sp-4" data-size-row={what as string}>
              <span className="type-caption w-24 text-paper-11">{what as string}</span>
              {SIZES.map((size) => (
                <Avatar key={size} name={(person as Person).fullName} src={(person as Person).avatarUrl} size={size} data-sized={size} />
              ))}
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-sp-4" data-size-row="self">
            <span className="type-caption w-24 text-paper-11">yourself</span>
            {SIZES.map((size) => (
              <Avatar key={size} name="Shem Joshua M. Dumpor" size={size} self />
            ))}
          </div>
        </div>
      </Section>

      <Section id="states" title="States" intro="No photo, a photo on its way, loaded, a photo that failed, a name with no letters, and an upload running.">
        <div className="surface-raised rounded-card flex flex-wrap gap-sp-6 p-sp-5">
          <StateCell label="none">
            <Avatar name="Ana Villanueva" size="lg" data-state-of="none" />
          </StateCell>
          <StateCell label="loading">
            <AvatarFrame name="Ana Villanueva" src={`${DIR}/portrait-warm.jpg`} state="loading" size="lg" data-state-of="loading" />
          </StateCell>
          <StateCell label="loaded">
            <Avatar name="Karl C." src={`${DIR}/portrait-warm.jpg`} size="lg" data-state-of="loaded" />
          </StateCell>
          <StateCell label="loaded, white">
            <Avatar name="Rhea V." src={`${DIR}/portrait-light.jpg`} size="lg" data-state-of="loaded-light" />
          </StateCell>
          <StateCell label="broken">
            <Avatar name="Paolo Sarmiento" src="/media/profiles/000000000000000000000000.jpg" size="lg" data-state-of="broken" />
          </StateCell>
          <StateCell label="nameless">
            <Avatar name="🙂 123" size="lg" data-state-of="nameless" />
          </StateCell>
          <StateCell label="busy">
            <Avatar name="Jhoana S." size="lg" self busy data-state-of="busy" />
          </StateCell>
          <StateCell label="labelled">
            <Avatar name="Élise Ñuñez" size="lg" label data-state-of="labelled" />
          </StateCell>
        </div>
      </Section>

      <Section id="stacks" title="Groups" intro="At most three, then how many more, each ringed in the paper it sits on. Heard as one picture: who, and how many others.">
        <div className="grid gap-sp-3 md:grid-cols-3">
          {PAPERS.map(([paper, bg]) => (
            <div key={paper} className={`${bg} rounded-card flex flex-col gap-sp-3 border border-paper-5 p-sp-4`} data-paper={paper}>
              <span className="type-caption text-paper-11">{paper}</span>
              <AvatarStack label="Reviewed by" people={PEOPLE.slice(0, 2)} ring={paper} data-stack={`${paper}-2`} />
              <AvatarStack label="Reviewed by" people={PEOPLE.slice(0, 3)} ring={paper} data-stack={`${paper}-3`} />
              <AvatarStack label="Reviewed by" people={PEOPLE.slice(0, 5)} ring={paper} selfId="p2" data-stack={`${paper}-5`} />
              <AvatarStack label="Saved by" people={PEOPLE.slice(0, 3)} total={12} ring={paper} size="md" data-stack={`${paper}-12`} />
            </div>
          ))}
        </div>
      </Section>

      <Section id="lines" title="Person lines" intro="The avatar, then the name over one muted line: a seller on an item, a reviewer on a review.">
        <div className="surface-raised rounded-card flex max-w-2xl flex-col gap-sp-5 p-sp-5" data-cell="lines">
          <PersonLine person={PEOPLE[1]} detail="4.6 ★ · 5 reviews" data-line="md-photo" />
          <PersonLine person={PEOPLE[0]} detail="Seller since Oct 2026" data-line="md" />
          <PersonLine person={PEOPLE[2]} detail="Oct 28" size="sm" data-line="sm" />
          <PersonLine person={{ fullName: "Shem Joshua M. Dumpor" }} detail="You" self size="sm" data-line="sm-self" />
          <div className="max-w-[240px]">
            <PersonLine person={{ fullName: "Maria Concepcion Villanueva-Dela Cruz" }} detail="2 reviews" data-line="long" />
          </div>
        </div>
      </Section>

      <Section id="controls" title="In a control" intro="An avatar is never a control itself. The button around it has the hover, focus and press.">
        <div className="surface-raised rounded-card flex flex-wrap items-center gap-sp-7 p-sp-5">
          <button
            type="button"
            aria-label="Your account, Shem Joshua M. Dumpor"
            className="inline-flex size-11 items-center justify-center rounded-pill outline-none hover:bg-paper-3 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-paper-12 active:bg-paper-4"
            data-rest="account"
          >
            <Avatar name="Shem Joshua M. Dumpor" size="sm" self />
          </button>
          <ChangePhoto user={{ fullName: "Ana Villanueva" }} busy={false} onPick={() => {}} data-rest="change" />
          <ChangePhoto user={{ fullName: "Ana Villanueva" }} busy onPick={() => {}} data-rest="change-busy" />
        </div>
      </Section>
    </main>
  );
}
