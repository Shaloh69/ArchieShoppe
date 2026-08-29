"use client";

/**
 * Landing page — Phase 2 §2.1.
 *
 * Template: Flowbite marketing hero blocks (design/templates/shop-landing.png). Took the
 * bones — centred headline, subhead, dual CTA, a supporting stats strip — and re-skinned
 * with Phase 1 tokens. None of its colours or copy.
 *
 * This route used to be a bare `redirect("/browse")`, so UniThrift had no front door at
 * all: a student arriving from a link landed straight in a product grid with no
 * explanation of what the lockers are or why they should trust a stranger's listing.
 *
 * Signed-in users still go straight to /browse — they have already been sold.
 *
 * The stats are real, fetched from the two public endpoints (`/api/lockers` and
 * `/api/items` are both unauthenticated — confirmed in the Phase 0 API audit). A marketing
 * page quoting invented numbers about a six-locker fleet would be found out immediately by
 * anyone who then clicked through to Browse.
 */

import { useEffect, useState } from "react";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { AnimatedBackground } from "@unithrift/design-system/react";

import { useAuth } from "@/contexts/auth-context";
import { configApi, itemsApi, lockersApi } from "@/lib/api-client";

interface LiveStats {
  activeListings: number;
  freeLockers: number;
  totalLockers: number;
  /**
   * Read from the API, never hardcoded. Analyzation.md §8 documents a 10% commission but
   * the running system charges 8% from PlatformConfig, and it is admin-editable — so a
   * number typed into this page would have been wrong the day it shipped and wrong again
   * the first time someone changed it. Quoting a fee publicly is a claim about what the
   * platform charges; it has to come from the platform.
   */
  feePct: number;
}

const STEPS = [
  {
    n: "01",
    title: "List it and rent a locker",
    body: "Photograph your item, set a price, and pick one of six lockers on campus. You choose how long you rent it for.",
    who: "Seller",
  },
  {
    n: "02",
    title: "Drop it off, get it verified",
    body: "Open your locker at the kiosk with a 6-character code. Cameras photograph the item and our verification pipeline records exactly what went in.",
    who: "Seller",
  },
  {
    n: "03",
    title: "Buy it, collect it, done",
    body: "Pay from your wallet, get a pickup code, and open the locker at the kiosk. You never have to meet anyone.",
    who: "Buyer",
  },
];

export default function LandingPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [stats, setStats] = useState<LiveStats | null>(null);

  // A signed-in student has already read this page once. Send them to the marketplace.
  useEffect(() => {
    if (!loading && user) router.replace("/browse");
  }, [loading, user, router]);

  useEffect(() => {
    (async () => {
      try {
        const [items, lockers, fee] = await Promise.all([
          itemsApi.browse({}),
          lockersApi.all(),
          configApi.platformFee(),
        ]);
        setStats({
          activeListings: items.items.length,
          freeLockers: lockers.slots.filter((s) => s.status === "EMPTY").length,
          totalLockers: lockers.slots.length,
          feePct: fee.feePct,
        });
      } catch {
        // Stats are a nice-to-have on a marketing page. If the API is unreachable the
        // strip is simply not rendered — far better than showing zeros, which would read
        // as "nobody uses this" rather than "we could not check".
        setStats(null);
      }
    })();
  }, []);

  return (
    <>
      <AnimatedBackground />

      <div className="min-h-screen bg-canvas text-ink">
        {/* ── Nav ───────────────────────────────────────────────────────── */}
        <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <span className="font-display text-xl font-bold text-brand-primary-700">
            UniThrift
          </span>
          <nav className="flex items-center gap-2">
            <NextLink
              className="rounded-full px-4 py-2 text-sm font-medium text-text-2 transition-colors hover:bg-surface-bg-3 hover:text-text-1"
              href="/browse"
            >
              Browse
            </NextLink>
            <NextLink
              className="btn-cta rounded-full px-5 py-2 text-sm"
              href="/auth/login"
            >
              Sign in
            </NextLink>
          </nav>
        </header>

        {/* ── Hero ──────────────────────────────────────────────────────── */}
        <section className="mx-auto max-w-3xl px-6 pb-6 pt-10 text-center sm:pt-16">
          <motion.p
            className="text-sm font-medium uppercase tracking-[0.18em] text-brand-primary-700"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            University of Cebu · Lapu-Lapu and Mandaue
          </motion.p>

          <motion.h1
            className="mt-4 font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.06 }}
          >
            Sell your stuff without
            <br />
            meeting a stranger.
          </motion.h1>

          <motion.p
            className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-text-2"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.12 }}
          >
            A second-hand marketplace built around six smart lockers on campus. You drop the
            item off; they pick it up. No meet-ups, no &ldquo;still available?&rdquo;, no
            handing cash to someone you found on Facebook.
          </motion.p>

          <motion.div
            className="mt-8 flex flex-wrap items-center justify-center gap-3"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.18 }}
          >
            <NextLink className="btn-cta rounded-xl px-7 py-3 text-base" href="/browse">
              Browse what&apos;s listed
            </NextLink>
            <NextLink
              className="rounded-xl border border-border-strong bg-surface-bg-1 px-7 py-3 text-base font-medium text-text-1 transition-colors hover:bg-surface-bg-3"
              href="/auth/register"
            >
              Start selling
            </NextLink>
          </motion.div>
        </section>

        {/* ── Live stats ────────────────────────────────────────────────── */}
        {stats && (
          <motion.section
            className="mx-auto mb-4 max-w-3xl px-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.24 }}
          >
            <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4 rounded-2xl border border-border-subtle bg-surface-bg-1/70 px-6 py-5 text-center shadow-sm backdrop-blur-sm">
              <Stat value={stats.activeListings} label="items listed right now" />
              <Stat
                value={`${stats.freeLockers}/${stats.totalLockers}`}
                label="lockers free"
              />
              <Stat value={`${stats.feePct}%`} label="platform fee, nothing hidden" />
            </div>
          </motion.section>
        )}

        {/* ── How it works ──────────────────────────────────────────────── */}
        <section className="mx-auto max-w-5xl px-6 py-16">
          <h2 className="text-center font-display text-3xl font-bold">How it works</h2>
          <p className="mx-auto mt-3 max-w-lg text-center text-text-2">
            Three steps, one kiosk, and a locker that only opens for the right code.
          </p>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <motion.div
                key={step.n}
                className="rounded-2xl border border-border-subtle bg-surface-bg-1 p-6 shadow-sm"
                /*
                 * Mount animation, NOT whileInView.
                 *
                 * These cards were scroll-revealed and therefore started at opacity 0.
                 * On a phone they sit below the fold, so they were simply blank — in a
                 * full-page screenshot, and for any reader whose IntersectionObserver
                 * does not fire. The page's entire explanation of how the product works
                 * should not be contingent on a scroll event.
                 *
                 * Animating on mount keeps the entrance without ever leaving content
                 * invisible, and stays deterministic for Phase 5's screenshot diffs.
                 */
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.24 + i * 0.08 }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-2xl font-bold text-brand-primary-300">
                    {step.n}
                  </span>
                  <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-accent-soft-ink">
                    {step.who}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-xl font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-text-2">{step.body}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* ── Safety — the actual value proposition ─────────────────────── */}
        <section className="mx-auto max-w-5xl px-6 pb-16">
          <div className="overflow-hidden rounded-3xl border border-border-subtle bg-canvas-alt p-8 sm:p-12">
            <div className="grid items-center gap-8 md:grid-cols-[1.2fr_1fr]">
              <div>
                <h2 className="font-display text-3xl font-bold leading-tight">
                  The whole point is that you never meet.
                </h2>
                <p className="mt-4 leading-relaxed text-text-2">
                  Selling second-hand on campus usually means agreeing to meet a stranger
                  somewhere quiet, carrying something worth money, and hoping. UniThrift
                  replaces that with a locker, a code, and a camera.
                </p>
                <ul className="mt-6 space-y-3">
                  {[
                    "Every item is photographed and fingerprinted when it goes in, so what you collect is what was listed.",
                    "Payment is held for 24 hours after pickup — if the item is wrong, you return it to the same locker.",
                    "Pickup codes are six characters, cryptographically generated, and single-use.",
                  ].map((line) => (
                    <li key={line} className="flex gap-3 text-sm leading-relaxed text-text-2">
                      <span
                        aria-hidden="true"
                        className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-success"
                      />
                      {line}
                    </li>
                  ))}
                </ul>
              </div>

              {/* A quiet nod to the six-slot fleet the whole product is built around. */}
              <div
                aria-hidden="true"
                className="grid grid-cols-3 gap-3"
              >
                {["S-01", "S-02", "S-03", "S-04", "S-05", "S-06"].map((slot, i) => (
                  <div
                    key={slot}
                    className="flex aspect-square items-center justify-center rounded-xl border border-border-strong/40 bg-surface-bg-1 text-xs font-medium text-text-3 shadow-sm"
                    style={{ opacity: 1 - i * 0.07 }}
                  >
                    {slot}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── Footer ────────────────────────────────────────────────────── */}
        <footer className="border-t border-border-subtle">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 py-8 text-sm text-text-3 sm:flex-row">
            <span>UniThrift · a student marketplace for UCLM</span>
            <div className="flex gap-5">
              <NextLink className="transition-colors hover:text-text-1" href="/browse">
                Browse
              </NextLink>
              <NextLink className="transition-colors hover:text-text-1" href="/auth/login">
                Sign in
              </NextLink>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}

function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div>
      <p className="font-display text-2xl font-bold text-brand-primary-700">{value}</p>
      <p className="mt-0.5 text-xs text-text-3">{label}</p>
    </div>
  );
}
