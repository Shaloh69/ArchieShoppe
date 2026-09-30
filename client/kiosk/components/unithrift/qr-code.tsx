"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

/** Renders `value` as an inline SVG QR code. Generated client-side, once, on mount. */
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

  if (!svg) {
    return (
      <div
        className={`animate-pulse rounded-xl bg-surface-bg-3 ${className}`}
      />
    );
  }

  // eslint-disable-next-line react/no-danger -- generated locally, never user input
  return <div className={className} dangerouslySetInnerHTML={{ __html: svg }} />;
}
