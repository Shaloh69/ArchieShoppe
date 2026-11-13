"use client";

// Reference: design/references/elements/qr-code/ (Ant Design QRCode: states drawn on the code itself; the active code on a
// plain card with a generous quiet zone and a mark in a cleared centre).
//
// A QR a phone scans to open the shop instead of typing a URL on the touchscreen. Black on white (scans best under the kiosk's
// lights), error correction H so the small centre mark never costs a scan, a 4-module quiet zone, the short URL printed under
// it for anyone who cannot scan. No URL configured: says so and draws no code (a dead code is worse than none).

import { useEffect, useState } from "react";
import QRCode from "qrcode";

import { shopUrlApi } from "@/lib/api-client";
import { QA_MODE } from "@/lib/qa-mode";

import "./qr-code.css";

export type QrState = "loading" | "active" | "unavailable";

/** The URL as people read it: no scheme, no trailing slash. */
export function shortUrl(url: string): string {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

const usable = (v: string | null | undefined): v is string => !!v && /^https?:\/\/\S+$/.test(v);

const BUILT_IN_SHOP_URL = process.env.NEXT_PUBLIC_SHOP_URL ?? "http://localhost:3000";
let liveShopUrl: string | null = null;

/**
 * Where a phone opens the shop: the address the API reports now (the quick tunnel hands out a new hostname on every restart, so the
 * one baked into the build goes stale and the QR stops working), else the built-in one. QA mode keeps the built-in address so the
 * frozen baselines do not depend on today's tunnel.
 */
export function useShopUrl(): string {
  const [url, setUrl] = useState<string>(liveShopUrl ?? BUILT_IN_SHOP_URL);
  useEffect(() => {
    if (QA_MODE) return;
    let alive = true;
    shopUrlApi
      .get()
      .then((r) => {
        if (!r.url || !usable(r.url)) return;
        liveShopUrl = r.url;
        if (alive) setUrl(r.url);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return url;
}

/** A QR to the shop (or a path under it) at the live address. */
export function ShopQr({ path = "", ...rest }: { path?: string } & Omit<QrBlockProps, "value">) {
  const base = useShopUrl().replace(/\/$/, "");
  return <QrBlock value={base + path} {...rest} />;
}

export interface QrBlockProps {
  /** What the code opens. null / empty / not an http(s) URL: the unavailable state. */
  value: string | null | undefined;
  /** One line saying what scanning does ("Open the shop on your phone"). */
  label: string;
  /** Hold the loading state (QA and the harness). */
  forceLoading?: boolean;
  size?: "md" | "lg";
}

export function QrBlock({ value, label, forceLoading = false, size = "lg" }: QrBlockProps) {
  const [svg, setSvg] = useState<{ for: string; markup: string } | null>(null);
  const ok = usable(value);

  useEffect(() => {
    if (!ok) return;
    let alive = true;
    QRCode.toString(value, { type: "svg", errorCorrectionLevel: "H", margin: 4, color: { dark: "#000000", light: "#FFFFFF" } }).then(
      (markup) => alive && setSvg({ for: value, markup }),
      () => alive && setSvg(null),
    );
    return () => {
      alive = false;
    };
  }, [ok, value]);

  const state: QrState = !ok ? "unavailable" : forceLoading || svg?.for !== value ? "loading" : "active";

  return (
    <figure className="qr-block" data-qr-state={state} data-qr-value={ok ? value : ""} data-size={size}>
      <div className="qr-card">
        {state === "active" && svg && (
          <>
            {/* eslint-disable-next-line react/no-danger -- generated here from a configured URL, never user input */}
            <div className="qr-code" data-qr-svg="" role="img" aria-label={`QR code for ${shortUrl(value as string)}`} dangerouslySetInnerHTML={{ __html: svg.markup }} />
            <span className="qr-mark" aria-hidden>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="5" y="3" width="14" height="18" rx="2" />
                <path d="M15 11v2" />
              </svg>
            </span>
          </>
        )}
        {state === "loading" && <div className="qr-placeholder" role="status" aria-label="Making the QR code" />}
        {state === "unavailable" && (
          <div className="qr-unavailable" role="status">
            <p className="type-body-lg font-semibold">No QR code here yet</p>
            <p className="type-body text-paper-11">Ask the attendant for the shop address.</p>
          </div>
        )}
      </div>
      {state !== "unavailable" && (
        <figcaption className="qr-caption">
          <span className="type-body-lg font-semibold">{label}</span>
          <span className="type-body text-paper-11" data-qr-short="">
            {ok ? shortUrl(value as string) : ""}
          </span>
        </figcaption>
      )}
    </figure>
  );
}
