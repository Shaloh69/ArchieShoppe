/**
 * Phase 1 §1.2 — the type pairing.
 *
 * Fraunces for display: a variable serif with a real optical "soft" axis (SOFT) and a
 * wonky axis, which is what gives the thrifted-paper warmth without tipping into costume.
 * Only the soft axis is dialled up here; wonk stays off, because at heading sizes it reads
 * as a mistake rather than as character.
 *
 * Inter for body and UI. The apps previously used Space Grotesk, which is a display face
 * doing body-text work — it is what made dense admin tables feel noisy. Inter is designed
 * for exactly that job and is what HeroUI already targets, so no second sans is added.
 *
 * Both are loaded through next/font, so they self-host with no layout shift and no
 * render-blocking request to Google.
 */

import {
  Bricolage_Grotesque as FontTitle,
  Figtree as FontText,
  Fraunces as FontDisplay,
  Inter as FontSans,
  JetBrains_Mono as FontMono,
} from "next/font/google";

export const fontSans = FontSans({
  subsets: ["latin"],
  variable: "--font-sans-loaded",
  display: "swap",
});

export const fontDisplay = FontDisplay({
  subsets: ["latin"],
  variable: "--font-display-loaded",
  display: "swap",
  // Fraunces is a variable font, so the full weight range comes for free and `weight`
  // must be omitted entirely — next/font rejects `axes` alongside an explicit weight list.
  // SOFT rounds the terminals; opsz lets the face adapt across the type scale.
  axes: ["SOFT", "opsz"],
});

export const fontMono = FontMono({
  subsets: ["latin"],
  variable: "--font-mono-loaded",
  display: "swap",
});

/**
 * Phase 5D: the overall template's type (Reference: design/references/theming/typography/,
 * owner 2026-11-04: one template, the kiosk uses the shop's). Bricolage Grotesque for titles,
 * Figtree for text. Additive beside the trio above, which keeps serving the kiosk pages not yet
 * rebuilt. The kiosk's touch scale is in styles/kiosk-scale.css.
 */
export const fontTitle = FontTitle({
  subsets: ["latin"],
  variable: "--font-title-loaded",
  display: "swap",
  axes: ["opsz"],
});

export const fontText = FontText({
  subsets: ["latin"],
  variable: "--font-text-loaded",
  display: "swap",
});
