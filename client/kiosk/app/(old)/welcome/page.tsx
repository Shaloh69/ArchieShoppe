"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import NextLink from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { AnimatedBackground, DURATION, EASE, Mascot } from "@unithrift/design-system/react";

import { useAuth } from "@/contexts/auth-context";
import {
  assetUrl,
  itemsApi,
  kioskAdSlidesApi,
  type ApiItem,
  type ApiKioskAdSlide,
} from "@/lib/api-client";
import { conditionLabel } from "@/lib/unithrift-mocks";
import { peso } from "@/lib/unithrift-format";
import { QrCode } from "@/components/unithrift/qr-code";
import { HowItWorksOverlay } from "@/components/unithrift/how-it-works-overlay";

const SHOP_URL = process.env.NEXT_PUBLIC_SHOP_URL ?? "http://localhost:3000";
const DEFAULT_SLIDE_MS = 16_000;

// Falls back to this fixed 4-slide sequence only if GET /api/kiosk-ad-slides is ever
// unreachable — the admin-configurable rows (Phase 4 §4.2) are the real source and carry
// this exact copy as their seeded starting content.
const FALLBACK_SLIDES: ApiKioskAdSlide[] = [
  {
    id: "fallback-how", kind: "HOW_IT_WORKS", order: 0, active: true, durationMs: DEFAULT_SLIDE_MS,
    heading: "How UniThrift Works",
    content: {
      steps: [
        { n: "1", title: "List & rent a locker", body: "Sellers post an item from their phone and rent one of six physical slots." },
        { n: "2", title: "Photographed on drop-off", body: "A camera photographs the item the moment it's placed — the reference photo for later." },
        { n: "3", title: "Buyer picks up with a code", body: "Pay from your wallet, then unlock the locker right here with your pickup code." },
      ],
    },
  },
  { id: "fallback-recent", kind: "RECENT_ITEMS", order: 1, active: true, durationMs: DEFAULT_SLIDE_MS, heading: "Recently Listed on Campus", content: { limit: 4 } },
  {
    id: "fallback-safety", kind: "SAFETY", order: 2, active: true, durationMs: DEFAULT_SLIDE_MS,
    heading: "Built for Campus Safety",
    content: {
      title: "Skip the risky meet-up.",
      body: "Every item is photographed on drop-off and handed over through a locked, verified locker — no off-campus meetups, no cash in hand.",
    },
  },
  {
    id: "fallback-qr", kind: "QR", order: 3, active: true, durationMs: DEFAULT_SLIDE_MS,
    heading: "Browse From Your Phone",
    content: { caption: "Scan to browse the full UniThrift catalogue anytime, from your own phone." },
  },
];

interface HowItWorksStep { n: string; title: string; body: string }

function HowItWorksSlide({ heading, content }: { heading: string; content: Record<string, unknown> | null }) {
  const steps = (content?.steps as HowItWorksStep[] | undefined) ?? [];
  return (
    <div className="flex h-full flex-col justify-center gap-6 px-4">
      <p className="text-center text-lg uppercase tracking-[0.3em] text-brand-primary-400">
        {heading}
      </p>
      <div className="grid gap-5 md:grid-cols-3">
        {steps.map((s) => (
          <div
            key={s.n}
            className="rounded-2xl border border-border-subtle bg-surface-bg-2/80 p-6 text-center backdrop-blur-sm"
          >
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-action-700 text-xl font-bold text-white">
              {s.n}
            </div>
            <p className="text-xl font-semibold text-text-1">{s.title}</p>
            <p className="mt-2 text-base text-text-3">{s.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function RecentItemsSlide({ heading, items }: { heading: string; items: ApiItem[] }) {
  return (
    <div className="flex h-full flex-col justify-center gap-6 px-4">
      <p className="text-center text-lg uppercase tracking-[0.3em] text-brand-primary-400">
        {heading}
      </p>
      {items.length === 0 ? (
        <p className="text-center text-lg text-text-3">
          New listings appear here throughout the day.
        </p>
      ) : (
        <div className="grid gap-5 md:grid-cols-4">
          {items.slice(0, 4).map((item) => (
            <div
              key={item.id}
              className="overflow-hidden rounded-2xl border border-border-subtle bg-surface-bg-2/80 backdrop-blur-sm"
            >
              {item.imageUrl ? (
                <img
                  alt={item.title}
                  className="aspect-square w-full object-cover"
                  src={assetUrl(item.imageUrl)}
                />
              ) : (
                <div className="aspect-square w-full bg-gradient-to-br from-brand-primary-900 to-brand-primary-700" />
              )}
              <div className="p-3">
                <p className="truncate text-base font-semibold text-text-1">
                  {item.title}
                </p>
                <p className="text-sm text-text-3">
                  {conditionLabel(item.condition)}
                </p>
                <p className="text-lg font-semibold text-brand-primary-800">
                  {peso(item.displayPrice ?? Number(item.price))}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SafetySlide({ heading, content }: { heading: string; content: Record<string, unknown> | null }) {
  const title = (content?.title as string | undefined) ?? "Skip the risky meet-up.";
  const body = (content?.body as string | undefined) ??
    "Every item is photographed on drop-off and handed over through a locked, verified locker — no off-campus meetups, no cash in hand.";
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 px-6 text-center">
      <p className="text-lg uppercase tracking-[0.3em] text-brand-primary-400">
        {heading}
      </p>
      <p className="max-w-2xl text-3xl font-semibold text-text-1">{title}</p>
      <p className="max-w-xl text-lg text-text-3">{body}</p>
    </div>
  );
}

function QrSlide({ heading, content }: { heading: string; content: Record<string, unknown> | null }) {
  const caption = (content?.caption as string | undefined) ??
    "Scan to browse the full UniThrift catalogue anytime, from your own phone.";
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 px-6 text-center">
      <p className="text-lg uppercase tracking-[0.3em] text-brand-primary-400">
        {heading}
      </p>
      <QrCode className="h-48 w-48" value={SHOP_URL} />
      <p className="max-w-md text-lg text-text-3">{caption}</p>
    </div>
  );
}

function renderSlide(slide: ApiKioskAdSlide, recentItems: ApiItem[]) {
  switch (slide.kind) {
    case "HOW_IT_WORKS":
      return <HowItWorksSlide content={slide.content} heading={slide.heading} key={slide.id} />;
    case "RECENT_ITEMS":
      return <RecentItemsSlide heading={slide.heading} items={recentItems} key={slide.id} />;
    case "SAFETY":
      return <SafetySlide content={slide.content} heading={slide.heading} key={slide.id} />;
    case "QR":
      return <QrSlide content={slide.content} heading={slide.heading} key={slide.id} />;
  }
}

export default function KioskWelcomePage() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [slide, setSlide] = useState(0);
  const [recentItems, setRecentItems] = useState<ApiItem[]>([]);
  // Phase 4 §4.2: admin-configurable ad content (kiosk_ad_slides), fetched from the real
  // API rather than hardcoded. FALLBACK_SLIDES only covers the API being unreachable —
  // the attract loop must never go blank on a shared public device.
  const [slideData, setSlideData] = useState<ApiKioskAdSlide[]>(FALLBACK_SLIDES);
  // Phase 3 §3.4: "full-screen crossfade with a waking up motion when a user touches the
  // idle screen" — distinct from the generic <PageTransition/> every route already gets,
  // which only animates the INCOMING page. This fires at the moment of the tap itself, on
  // the attract loop's own screen, before navigation — the thing that actually reads as
  // "waking up" rather than just "the next page arrived."
  const [waking, setWaking] = useState<"buy" | "sell" | null>(null);
  // §5B.1: a one-shot greeting wave when the idle screen first loads — mascot stays
  // "idle" the rest of the time it's waiting. This component owns the timer, not
  // <Mascot/> itself (it never owns one — see its own file comment), same division of
  // responsibility this page already uses for <LockerUnlockAnimation/>-style primitives.
  const [mascotPose, setMascotPose] = useState<"idle" | "wave">("idle");
  // §5B.4: on-demand only — a shared public device can't track "seen it" per device, so
  // this never auto-opens, which is also what keeps it from blocking a returning user.
  const [tutorialOpen, setTutorialOpen] = useState(false);
  useEffect(() => {
    setMascotPose("wave");
    const timer = window.setTimeout(() => setMascotPose("idle"), 800);
    return () => window.clearTimeout(timer);
  }, []);

  const wake = (which: "buy" | "sell", href: string) => {
    if (waking) return; // one tap, not two overlapping wakes from a double-tap
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      router.push(href);
      return;
    }
    setWaking(which);
    window.setTimeout(() => router.push(href), 340);
  };

  // Belt-and-suspenders with KioskIdleGuard's own logout-on-timeout: any path back to
  // /welcome (idle timeout, an explicit Cancel, the buy-success auto-return timer, even
  // the browser back button) must never leave the next person in line signed in as the
  // last one. Shared public device — an in-memory token survives a client-side route
  // change on its own, so arriving here is the one guaranteed checkpoint.
  useEffect(() => {
    if (user) logout();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount only
  }, []);

  useEffect(() => {
    itemsApi
      .browse({ limit: "4", sortBy: "newest" })
      .then((res) => setRecentItems(res.items))
      .catch(() => setRecentItems([]));
  }, []);

  useEffect(() => {
    kioskAdSlidesApi
      .active()
      .then((res) => {
        if (res.slides.length > 0) setSlideData(res.slides);
      })
      .catch(() => {
        /* keep FALLBACK_SLIDES */
      });
  }, []);

  const slides = slideData.map((s) => renderSlide(s, recentItems));

  // Each slide carries its own durationMs (admin-editable), so this is a per-slide
  // timeout that re-arms on every advance rather than one fixed-interval timer.
  useEffect(() => {
    const current = slideData[slide % slideData.length];
    const ms = current?.durationMs ?? DEFAULT_SLIDE_MS;
    const timer = window.setTimeout(() => {
      setSlide((s) => (s + 1) % slideData.length);
    }, ms);
    return () => window.clearTimeout(timer);
  }, [slide, slideData]);

  return (
    <motion.div
      // §5B.2: a one-shot "arrival" on first mount — every real mount, including the
      // idle-timeout's forced return here, not just the very first load — so the screen
      // visibly arrives instead of snapping straight to slide 0. DURATION.slow/EASE.outSoft
      // is the same pairing kiosk's own page-transition variant already uses for
      // "deliberate emphasis" (packages/design-system/react/variants.ts).
      animate={{ opacity: 1, scale: 1 }}
      // `isolate`: <AnimatedBackground/> sits at -z-10; without its own stacking context here
      // it falls behind <main>'s opaque gradient once the scale settles to `transform: none`
      // (measured 2026-10-29, the day the kiosk first generated `-z-10` at all).
      className="relative isolate flex min-h-[calc(100vh-3rem)] w-full flex-col overflow-hidden"
      initial={{ opacity: 0, scale: 0.94 }}
      transition={{ duration: DURATION.slow, ease: EASE.outSoft }}
    >
      <AnimatedBackground intensity="cinematic" />

      <button
        className="focus-ring absolute left-4 top-4 z-10 flex h-11 items-center gap-1.5 rounded-full border border-border-subtle bg-surface-bg-2/80 px-4 text-sm font-medium text-text-2 backdrop-blur-sm hover:bg-surface-bg-3"
        onClick={() => setTutorialOpen(true)}
      >
        <svg fill="none" height="16" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" width="16">
          <circle cx="12" cy="12" r="9" />
          <path d="M9.5 9a2.5 2.5 0 0 1 4.9.8c0 1.7-2.4 1.9-2.4 3.5" strokeLinecap="round" />
          <path d="M12 17h.01" strokeLinecap="round" />
        </svg>
        How it works
      </button>

      <div className="relative flex-1 overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={slide}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="absolute inset-0"
            exit={{ opacity: 0, scale: 0.98, y: -10 }}
            initial={{ opacity: 0, scale: 1.04, y: 10 }}
            transition={{ duration: 0.8, ease: EASE.outSoft }}
          >
            {slides[slide]}
          </motion.div>
        </AnimatePresence>

        {/* Slide position dots */}
        <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-2">
          {slides.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 w-6 rounded-full transition-colors ${
                i === slide ? "bg-brand-primary-500" : "bg-surface-bg-4"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Always-visible primary actions — the "tap to start" affordance. Two, because
          the product has exactly two entry points (buy vs. sell); both pulse gently. */}
      <div className="relative z-10 mx-auto w-full max-w-4xl px-4 pb-6 pt-4">
        <div className="relative mx-auto mb-2 h-24 w-36">
          <span aria-hidden className="mascot-halo" />
          <Mascot className="relative mx-auto h-24 w-24" pose={mascotPose} />
        </div>
        <p className="mb-3 text-center text-base text-text-3">Tap to start</p>
        <div className="grid gap-4 md:grid-cols-2">
          <Button
            delay={0}
            href="/buy"
            label="BUY"
            onNavigate={() => wake("buy", "/buy")}
            sub="Pick up an order or shop right here"
          />
          <Button
            delay={0.08}
            href="/sell/code"
            label="SELL"
            onNavigate={() => wake("sell", "/sell/code")}
            sub="Enter your seller code to drop off"
          />
        </div>
      </div>

      <AnimatePresence>
        {waking && (
          <motion.div
            animate={{ opacity: 1 }}
            aria-hidden="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-surface-bg-0"
            initial={{ opacity: 0 }}
            transition={{ duration: DURATION.slow, ease: EASE.outSoft }}
          >
            <motion.div
              animate={{ scale: 1.6, opacity: 0 }}
              className={`h-24 w-24 rounded-full ${
                waking === "buy" ? "bg-brand-action-700" : "bg-brand-primary-700"
              }`}
              initial={{ scale: 0.4, opacity: 0.7 }}
              transition={{ duration: DURATION.slow, ease: EASE.outSoft }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <HowItWorksOverlay isOpen={tutorialOpen} onClose={() => setTutorialOpen(false)} />
    </motion.div>
  );
}

function Button({
  href,
  label,
  sub,
  onNavigate,
  delay,
}: {
  href: string;
  label: string;
  sub: string;
  onNavigate: () => void;
  /** Stagger offset (s) for the shared first-mount reveal — not re-run on re-render. */
  delay: number;
}) {
  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      initial={{ opacity: 0, y: 14 }}
      transition={{ duration: DURATION.base, delay: DURATION.slow + delay, ease: EASE.outSoft }}
    >
      <NextLink
        className="kiosk-glow-action sale-shimmer block h-28 animate-pulse rounded-2xl text-center text-white transition-transform active:scale-[0.98] motion-reduce:animate-none"
        href={href}
        onClick={(e) => {
          e.preventDefault();
          onNavigate();
        }}
      >
        <div className="flex h-full flex-col items-center justify-center gap-1">
          <span className="text-3xl font-bold">{label}</span>
          <span className="text-sm font-normal opacity-90">{sub}</span>
        </div>
      </NextLink>
    </motion.div>
  );
}
