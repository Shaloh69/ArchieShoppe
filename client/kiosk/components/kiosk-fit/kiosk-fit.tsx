"use client";

// Fits the kiosk to the screen it is really on (owner, 2026-11-07: "the UI is too large in the kiosk, the monitor is 14 inch").
//
// Every kiosk size is a pixel value drawn for one 1080x1920 portrait screen (styles/kiosk-scale.css). On any smaller or
// landscape screen those same pixels fill more of the display, so everything looks oversized. This shrinks the whole page (CSS
// `zoom` on <html>) by min(width / 1080, height / 1920) whenever the screen is smaller than that design (down to a floor of 0.5, so touch targets stay usable), so the full 1080x1920
// screen always fits and nothing is cut off. At 1080x1920 or larger the factor is 1 and no zoom is set, which is what every
// captured baseline is taken at. It re-fits on resize and rotation.

import { useLayoutEffect } from "react";

export const DESIGN_W = 1080;
export const DESIGN_H = 1920;
/** Never shrink below this: at 0.5 a 112 px button is still 56 px (about 12 mm on a 14-inch panel) and body text 14 px. */
export const MIN_SCALE = 0.5;

/** The zoom for a viewport: shrink to fit the design screen, never enlarge. */
export function fitScale(width: number, height: number): number {
  if (!width || !height) return 1;
  return Math.max(MIN_SCALE, Math.min(1, width / DESIGN_W, height / DESIGN_H));
}

export function KioskFit() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const s = fitScale(window.innerWidth, window.innerHeight);
      // Zoom changes what innerWidth reports in some engines, so the fit is always taken against the unzoomed viewport.
      root.style.zoom = s < 1 ? String(Math.round(s * 1000) / 1000) : "";
      root.dataset.kioskFit = s < 1 ? String(s.toFixed(3)) : "1";
    };
    root.style.zoom = "";
    apply();
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, []);
  return null;
}
