"use client";

// Fits the kiosk to the screen it is really on (owner, 2026-11-07: "the UI is too large in the kiosk", then "make it responsive to adjust
// to any screen", then "too close to the edge"). Measured on the kiosk PC the same day: the panel is 768x1024, portrait, 96 DPI
// (Windows reports about 203x271 mm), not the 1080x1920 the design was drawn for.
//
// Every kiosk size is a pixel value drawn for one 1080x1920 portrait screen (styles/kiosk-scale.css), so on a smaller or differently
// shaped screen those same pixels fill more of the display and everything looks oversized. This shrinks the whole page (CSS `zoom`
// on <html>) by min((width - 2 safe) / 1080, (height - 2 safe) / 1920), down to a floor of 0.4, so the whole 1080x1920 screen and its safe margin always fit. At 1080x1920 or
// larger the factor is 1 and nothing is set, which is what every captured baseline is taken at. It re-fits on resize and rotation.
//
// While it is zoomed it also publishes, on <html>: --kiosk-zoom, --kiosk-vh (the real screen height in page pixels, because `100vh`
// is not zoom-adjusted), --kiosk-safe (a 28 physical px margin so nothing touches the screen's edge) and --kiosk-page-vh (the screen
// height less that margin top and bottom). rebuilt.css and each rebuilt screen's min-height read them.

import { useLayoutEffect } from "react";

export const DESIGN_W = 1080;
export const DESIGN_H = 1920;
/** Never shrink below this: at 0.4 a 112 px button is still 45 px and body text 11 px, the smallest that is still usable on a touch screen. */
export const MIN_SCALE = 0.4;
/** Margin kept clear on every side of a fitted screen, in physical pixels: none (owner 2026-11-07, it made the screens squeeze). */
export const SAFE_PX = 0;

/** The scale at which the full-height design plus its safe margin just fits the screen's height. */
export function heightFit(height: number): number {
  return (height - 2 * SAFE_PX) / DESIGN_H;
}

/**
 * The zoom for a viewport: the largest at which the whole 1080x1920 design fits the screen without scrolling, min(width / 1080,
 * height / 1920), never above 1 and never below MIN_SCALE. A screen at least 1080x1920 is left exactly as designed (1), which is
 * what every baseline is taken at. No margins, no side bands and no squeezed spacing are added (owner 2026-11-07: they made it
 * squeeze); the layout uses the whole screen. A larger size can be chosen on the kiosk with ?scale= (see readScaleOverride).
 */
export function fitScale(width: number, height: number): number {
  if (!width || !height) return 1;
  if (width >= DESIGN_W && height >= DESIGN_H) return 1;
  return Math.max(MIN_SCALE, Math.min(1, width / DESIGN_W, heightFit(height)));
}

/**
 * A fixed scale chosen on the kiosk itself, for a screen whose real physical size nothing on the PC can report (the kiosk PC has no
 * display driver and sees a "Generic Non-PnP Monitor"): open any kiosk page once with ?scale=0.62 and it is remembered in this
 * browser; ?scale=auto goes back to fitting the screen. Kept between 0.3 and 1.5.
 */
export const SCALE_KEY = "unithrift.kiosk.scale";
export function readScaleOverride(): number | null {
  try {
    const q = new URLSearchParams(window.location.search).get("scale");
    if (q === "auto") window.localStorage.removeItem(SCALE_KEY);
    else if (q && Number.isFinite(Number(q))) window.localStorage.setItem(SCALE_KEY, String(Math.min(1.5, Math.max(0.3, Number(q)))));
    const saved = Number(window.localStorage.getItem(SCALE_KEY));
    return Number.isFinite(saved) && saved > 0 ? saved : null;
  } catch {
    return null;
  }
}

const VARS = ["--kiosk-zoom", "--kiosk-vh", "--kiosk-safe", "--kiosk-page-vh", "--kiosk-squash"];

/** How much of the designed vertical spacing is kept once the scale is above the exact fit (see KioskFit). */
export const SQUASH = 1;

export function KioskFit() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      // Zoom changes what innerWidth reports in some engines, so the fit is always taken against the unzoomed viewport.
      root.style.zoom = "";
      const w = window.innerWidth;
      const h = window.innerHeight;
      const fixed = readScaleOverride();
      const s = fixed ?? fitScale(w, h);
      root.dataset.kioskScale = fixed ? "fixed" : "auto";
      if (s === 1) {
        VARS.forEach((v) => root.style.removeProperty(v));
        root.dataset.kioskFit = "1";
        return;
      }
      const safe = SAFE_PX / s;
      const vh = h / s;
      root.style.zoom = String(Math.round(s * 1000) / 1000);
      root.style.setProperty("--kiosk-zoom", String(s));
      root.style.setProperty("--kiosk-vh", `${vh}px`);
      root.style.setProperty("--kiosk-safe", `${safe}px`);
      root.style.setProperty("--kiosk-page-vh", `${vh - 2 * safe}px`);
      // Above the exact fit the full-height design no longer fits the screen, so the gaps and paddings (the spacing tokens in
      // styles/kiosk-scale.css) give up part of their height instead of the page scrolling. The type stays at its scale.
      if (s > heightFit(h) + 0.001) root.style.setProperty("--kiosk-squash", String(SQUASH));
      else root.style.removeProperty("--kiosk-squash");
      root.dataset.kioskFit = s.toFixed(3);
    };
    apply();
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, []);
  return null;
}
