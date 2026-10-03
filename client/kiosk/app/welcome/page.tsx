"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import NextLink from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { AnimatedBackground, DURATION, EASE } from "@unithrift/design-system/react";

import { useAuth } from "@/contexts/auth-context";
import { assetUrl, itemsApi, type ApiItem } from "@/lib/api-client";
import { conditionLabel } from "@/lib/unithrift-mocks";
import { peso } from "@/lib/unithrift-format";
import { QrCode } from "@/components/unithrift/qr-code";

const SHOP_URL = process.env.NEXT_PUBLIC_SHOP_URL ?? "http://localhost:3000";
const SLIDE_MS = 16_000;

function HowItWorksSlide() {
  const steps = [
    {
      n: "1",
      title: "List & rent a locker",
      body: "Sellers post an item from their phone and rent one of six physical slots.",
    },
    {
      n: "2",
      title: "Photographed on drop-off",
      body: "A camera photographs the item the moment it's placed — the reference photo for later.",
    },
    {
      n: "3",
      title: "Buyer picks up with a code",
      body: "Pay from your wallet, then unlock the locker right here with your pickup code.",
    },
  ];
  return (
    <div className="flex h-full flex-col justify-center gap-6 px-4">
      <p className="text-center text-lg uppercase tracking-[0.3em] text-brand-primary-400">
        How UniThrift Works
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

function RecentItemsSlide({ items }: { items: ApiItem[] }) {
  return (
    <div className="flex h-full flex-col justify-center gap-6 px-4">
      <p className="text-center text-lg uppercase tracking-[0.3em] text-brand-primary-400">
        Recently Listed on Campus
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

function SafetySlide() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 px-6 text-center">
      <p className="text-lg uppercase tracking-[0.3em] text-brand-primary-400">
        Built for Campus Safety
      </p>
      <p className="max-w-2xl text-3xl font-semibold text-text-1">
        Skip the risky meet-up.
      </p>
      <p className="max-w-xl text-lg text-text-3">
        Every item is photographed on drop-off and handed over through a locked,
        verified locker — no off-campus meetups, no cash in hand.
      </p>
    </div>
  );
}

function QrSlide() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 px-6 text-center">
      <p className="text-lg uppercase tracking-[0.3em] text-brand-primary-400">
        Browse From Your Phone
      </p>
      <div className="rounded-2xl border border-border-subtle bg-white p-4">
        <QrCode className="h-40 w-40" value={SHOP_URL} />
      </div>
      <p className="max-w-md text-lg text-text-3">
        Scan to browse the full UniThrift catalogue anytime, from your own phone.
      </p>
    </div>
  );
}

export default function KioskWelcomePage() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [slide, setSlide] = useState(0);
  const [recentItems, setRecentItems] = useState<ApiItem[]>([]);
  // Phase 3 §3.4: "full-screen crossfade with a waking up motion when a user touches the
  // idle screen" — distinct from the generic <PageTransition/> every route already gets,
  // which only animates the INCOMING page. This fires at the moment of the tap itself, on
  // the attract loop's own screen, before navigation — the thing that actually reads as
  // "waking up" rather than just "the next page arrived."
  const [waking, setWaking] = useState<"buy" | "sell" | null>(null);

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

  const slides = [
    <HowItWorksSlide key="how" />,
    <RecentItemsSlide items={recentItems} key="recent" />,
    <SafetySlide key="safety" />,
    <QrSlide key="qr" />,
  ];

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSlide((s) => (s + 1) % slides.length);
    }, SLIDE_MS);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  return (
    <div className="relative flex min-h-[calc(100vh-3rem)] w-full flex-col overflow-hidden">
      <AnimatedBackground intensity="attract" />

      <div className="relative flex-1 overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={slide}
            animate={{ opacity: 1 }}
            className="absolute inset-0"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: "easeInOut" }}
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
        <p className="mb-3 text-center text-base text-text-3">Tap to start</p>
        <div className="grid gap-4 md:grid-cols-2">
          <Button
            href="/buy"
            label="BUY"
            onNavigate={() => wake("buy", "/buy")}
            sub="Pick up an order or shop right here"
          />
          <Button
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
    </div>
  );
}

function Button({
  href,
  label,
  sub,
  onNavigate,
}: {
  href: string;
  label: string;
  sub: string;
  onNavigate: () => void;
}) {
  return (
    <NextLink
      className="kiosk-glow-action block h-28 animate-pulse rounded-2xl btn-cta text-center transition-transform active:scale-[0.98] motion-reduce:animate-none"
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
  );
}
