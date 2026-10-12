"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import QRCode from "qrcode";

/**
 * Renders `value` as an inline SVG QR code inside a ticket-style card — four small
 * corner-bracket accents (the "scan target" framing lifted from real ticket/boarding-pass
 * QR presentations, `design/templates/components/qr-ref-dribbble-ticket.png`) rather than
 * the bare code the caller previously had to wrap itself. Generated client-side, once, on
 * mount; fades in once ready instead of snapping from the loading placeholder, a one-shot
 * Framer fade (the proven-safe class, not a `repeat: Infinity` animation).
 */
export function QrCode({
  value,
  className = "",
}: {
  value: string;
  className?: string;
}) {
  const [svg, setSvg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setSvg(null);
    QRCode.toString(value, {
      type: "svg",
      margin: 1,
      color: { dark: "#2E2A24", light: "#00000000" },
    }).then((result) => {
      if (!cancelled) setSvg(result);
    });
    return () => {
      cancelled = true;
    };
  }, [value]);

  return (
    <div className={`relative rounded-2xl border border-border-subtle bg-white p-4 shadow-md ${className}`}>
      {/* Corner brackets — purely decorative "scan target" framing. */}
      {(["top-0 left-0 border-t-2 border-l-2 rounded-tl-lg", "top-0 right-0 border-t-2 border-r-2 rounded-tr-lg", "bottom-0 left-0 border-b-2 border-l-2 rounded-bl-lg", "bottom-0 right-0 border-b-2 border-r-2 rounded-br-lg"] as const).map((pos) => (
        <span
          key={pos}
          aria-hidden
          className={`pointer-events-none absolute h-4 w-4 border-brand-primary-500 ${pos}`}
          style={{ margin: 6 }}
        />
      ))}

      {svg ? (
        <motion.div
          animate={{ opacity: 1 }}
          className="h-full w-full"
          initial={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          // eslint-disable-next-line react/no-danger -- generated locally, never user input
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : (
        <div className="h-full w-full animate-pulse rounded-lg bg-surface-bg-3" />
      )}
    </div>
  );
}
