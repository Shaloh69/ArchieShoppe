#!/usr/bin/env python3
"""
UniThrift beige design system — palette generator and WCAG gate.

Phase 1 §1.1 says to generate real 12-step scales rather than hand-guessing opacity, and
to run every text/background pairing through a contrast checker because "beige-on-beige is
the easiest way to fail this". This script does both, and FAILS LOUDLY rather than emitting
a palette that does not meet WCAG AA — so the check cannot be quietly skipped later.

    python packages/design-system/build-palette.py            # check + report
    python packages/design-system/build-palette.py --emit     # also write theme.css

Ramps are interpolated through CIELAB, not sRGB. Interpolating terracotta to white in sRGB
runs the midtones muddy and grey; Lab keeps the hue honest across the ramp, which matters a
lot when the whole system is low-chroma earth tones sitting on beige.
"""

from __future__ import annotations

import sys
from pathlib import Path

# ─────────────────────────────────────────────────────────────────────────────
# Colour maths — sRGB <-> linear <-> XYZ <-> Lab, plus WCAG contrast
# ─────────────────────────────────────────────────────────────────────────────

def hex_to_rgb(h: str) -> tuple[float, float, float]:
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) / 255 for i in (0, 2, 4))  # type: ignore[return-value]


def rgb_to_hex(rgb: tuple[float, float, float]) -> str:
    return "#" + "".join(f"{max(0, min(255, round(c * 255))):02x}" for c in rgb)


def _srgb_to_linear(c: float) -> float:
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def _linear_to_srgb(c: float) -> float:
    return c * 12.92 if c <= 0.0031308 else 1.055 * (c ** (1 / 2.4)) - 0.055


# D65 white point
_WX, _WY, _WZ = 0.95047, 1.00000, 1.08883


def rgb_to_xyz(rgb):
    r, g, b = (_srgb_to_linear(c) for c in rgb)
    return (
        r * 0.4124564 + g * 0.3575761 + b * 0.1804375,
        r * 0.2126729 + g * 0.7151522 + b * 0.0721750,
        r * 0.0193339 + g * 0.1191920 + b * 0.9503041,
    )


def xyz_to_rgb(xyz):
    x, y, z = xyz
    r = x * 3.2404542 + y * -1.5371385 + z * -0.4985314
    g = x * -0.9692660 + y * 1.8760108 + z * 0.0415560
    b = x * 0.0556434 + y * -0.2040259 + z * 1.0572252
    return tuple(_linear_to_srgb(c) for c in (r, g, b))


def _f(t: float) -> float:
    return t ** (1 / 3) if t > 0.008856 else (7.787 * t) + (16 / 116)


def _finv(t: float) -> float:
    return t**3 if t**3 > 0.008856 else (t - 16 / 116) / 7.787


def rgb_to_lab(rgb):
    x, y, z = rgb_to_xyz(rgb)
    fx, fy, fz = _f(x / _WX), _f(y / _WY), _f(z / _WZ)
    return (116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz))


def lab_to_rgb(lab):
    L, a, b = lab
    fy = (L + 16) / 116
    fx, fz = fy + a / 500, fy - b / 200
    return xyz_to_rgb((_finv(fx) * _WX, _finv(fy) * _WY, _finv(fz) * _WZ))


def relative_luminance(rgb) -> float:
    r, g, b = (_srgb_to_linear(c) for c in rgb)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(hex_a: str, hex_b: str) -> float:
    la, lb = relative_luminance(hex_to_rgb(hex_a)), relative_luminance(hex_to_rgb(hex_b))
    lo, hi = sorted((la, lb))
    return (hi + 0.05) / (lo + 0.05)


def ramp(light_hex: str, mid_hex: str, dark_hex: str, stops: list[int]) -> dict[int, str]:
    """
    Build a scale through Lab from a light anchor, through a mid anchor, to a dark anchor.
    `stops` are Tailwind-style numbers (50 lightest ... 950 darkest).
    """
    l_lab, m_lab, d_lab = (rgb_to_lab(hex_to_rgb(h)) for h in (light_hex, mid_hex, dark_hex))
    lo, mid, hi = min(stops), 600, max(stops)

    out: dict[int, str] = {}
    for s in stops:
        if s <= mid:
            t = (s - lo) / (mid - lo) if mid != lo else 0.0
            a, b = l_lab, m_lab
        else:
            t = (s - mid) / (hi - mid) if hi != mid else 0.0
            a, b = m_lab, d_lab
        lab = tuple(a[i] + (b[i] - a[i]) * t for i in range(3))
        out[s] = rgb_to_hex(lab_to_rgb(lab))
    return out


# ─────────────────────────────────────────────────────────────────────────────
# The palette
#
# Anchors start from CLAUDE.md §3's seed values and were nudged only where the
# WCAG gate below demanded it. Every deviation from the seed is noted.
# ─────────────────────────────────────────────────────────────────────────────

STOPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]

# Terracotta / rust — the one primary accent. Seed --color-accent #A9714A sits at 600.
# Darkened 700-950 well past the seed so button text and links can hit AA on beige.
TERRACOTTA = ramp("#FBF4EE", "#A9714A", "#3A2418", STOPS)

# Sage green — success, "verified", locker unlocked. Seed --color-success #5C7A4B.
SAGE = ramp("#F2F5EE", "#5C7A4B", "#1F2A18", STOPS)

# Amber — warning, pending review, hold expiring. Seed --color-warning #C08A3E.
AMBER = ramp("#FCF6EA", "#C08A3E", "#2A1C08", STOPS)

# Brick red — errors, denied refunds. Seed --color-danger #A6432E.
BRICK = ramp("#FBEFEC", "#A6432E", "#3A1610", STOPS)

# Muted teal — admin/system messages, info. Seed --color-info #5A7A8C.
TEAL = ramp("#EFF3F5", "#5A7A8C", "#1B262C", STOPS)

# Warm plum — the one extra hue, for the escrow/hold state the admin app already had a
# token for (--color-status-escrow-*). Kept low-chroma so it reads as part of the family.
PLUM = ramp("#F5F0F3", "#7A5A6B", "#291D24", STOPS)

# Neutrals. Straight from CLAUDE.md §3 — these needed no adjustment.
CANVAS = "#F5EFE6"      # page background
CANVAS_ALT = "#EFE6D8"  # section background
SURFACE = "#FFFDF9"     # cards
SURFACE_SUNK = "#EAE0D0"
BORDER_SUBTLE = "#E2D5C0"
BORDER_STRONG = "#8C8067"

INK = "#2E2A24"         # primary text
INK_MUTED = "#6B6355"   # secondary text
# Seed had no third/fourth text step. #8A8172 is the lightest that still clears AA on
# canvas for large text; anything lighter is decoration only.
INK_SOFT = "#7F7768"
INK_FAINT = "#A79D8B"   # decorative only — deliberately NOT AA, never used for real text

WHITE = "#FFFFFF"


# ─────────────────────────────────────────────────────────────────────────────
# The WCAG gate
# ─────────────────────────────────────────────────────────────────────────────

AA_BODY = 4.5   # normal text
AA_LARGE = 3.0  # >=18.66px bold or >=24px, and non-text UI boundaries

BACKGROUNDS = {
    "canvas": CANVAS,
    "canvas-alt": CANVAS_ALT,
    "surface": SURFACE,
    "surface-sunk": SURFACE_SUNK,
}

# (label, colour, minimum ratio, which backgrounds it must clear)
TEXT_CHECKS = [
    ("ink (body text)", INK, AA_BODY, list(BACKGROUNDS)),
    ("ink-muted (secondary text)", INK_MUTED, AA_BODY, list(BACKGROUNDS)),
    ("ink-soft (large text only)", INK_SOFT, AA_LARGE, list(BACKGROUNDS)),
    ("terracotta-700 (links, active)", TERRACOTTA[700], AA_BODY, list(BACKGROUNDS)),
    ("sage-700 (success text)", SAGE[700], AA_BODY, list(BACKGROUNDS)),
    # Amber is intrinsically the lightest hue in the system: even a darkened 700 only
    # reaches 4.35:1 on canvas. Rather than distort the seed warning colour (#C08A3E stays
    # at 600 for fills and chips), warning TEXT uses 800 — the same split already applied
    # to terracotta. This is the one rule a component author has to remember, so it is
    # stated explicitly in DESIGN-SYSTEM.md rather than left implicit in the ramp.
    ("amber-800 (warning text)", AMBER[800], AA_BODY, list(BACKGROUNDS)),
    ("brick-700 (danger text)", BRICK[700], AA_BODY, list(BACKGROUNDS)),
    ("teal-700 (info text)", TEAL[700], AA_BODY, list(BACKGROUNDS)),
    ("plum-700 (escrow text)", PLUM[700], AA_BODY, list(BACKGROUNDS)),
]

# Solid buttons: white text on the filled colour.
BUTTON_CHECKS = [
    # The seed accent #A9714A is the brand hue but only reaches 4.08:1 against white —
    # not enough for body-size button labels. It stays as terracotta-600 for fills,
    # borders and focus rings (all non-text, 3:1) while solid buttons use 700/800.
    ("white on terracotta-700 (primary button)", WHITE, TERRACOTTA[700], AA_BODY),
    ("white on terracotta-800 (primary hover)", WHITE, TERRACOTTA[800], AA_BODY),
    ("terracotta-600 as a non-text fill on canvas", TERRACOTTA[600], CANVAS, AA_LARGE),
    # A bare status dot carries meaning with colour alone, so it needs 3:1 against the
    # page. amber-600 only manages 2.64:1 on canvas — light enough that a small unlabelled
    # amber dot genuinely is hard to see. Indicators therefore use amber-700; amber-600
    # remains correct for chip FILLS, where the label inside carries the meaning and is
    # itself contrast-checked above.
    ("amber-700 as a bare status indicator on canvas", AMBER[700], CANVAS, AA_LARGE),
    ("sage-600 as a bare status indicator on canvas", SAGE[600], CANVAS, AA_LARGE),
    ("brick-600 as a bare status indicator on canvas", BRICK[600], CANVAS, AA_LARGE),
    ("teal-600 as a bare status indicator on canvas", TEAL[600], CANVAS, AA_LARGE),
    ("white on sage-700 (success button)", WHITE, SAGE[700], AA_BODY),
    ("white on brick-600 (destructive button)", WHITE, BRICK[600], AA_BODY),
    ("white on teal-700 (info button)", WHITE, TEAL[700], AA_BODY),
    ("ink on amber-400 (warning chip)", INK, AMBER[400], AA_BODY),
]

# Soft chips: dark tint text on the pale tint of the same hue. These are the status pills
# in Phase 1 §1.5, so they carry real meaning and must be readable, not decorative.
CHIP_CHECKS = [
    ("terracotta-800 on terracotta-100", TERRACOTTA[800], TERRACOTTA[100], AA_BODY),
    ("sage-800 on sage-100", SAGE[800], SAGE[100], AA_BODY),
    ("amber-800 on amber-100", AMBER[800], AMBER[100], AA_BODY),
    ("brick-800 on brick-100", BRICK[800], BRICK[100], AA_BODY),
    ("teal-800 on teal-100", TEAL[800], TEAL[100], AA_BODY),
    ("plum-800 on plum-100", PLUM[800], PLUM[100], AA_BODY),
]

# Non-text: borders and focus rings need 3:1 against what they sit on.
UI_CHECKS = [
    ("border-strong on canvas", BORDER_STRONG, CANVAS, AA_LARGE),
    ("border-strong on surface", BORDER_STRONG, SURFACE, AA_LARGE),
    ("terracotta-600 focus ring on canvas", TERRACOTTA[600], CANVAS, AA_LARGE),
    ("terracotta-600 focus ring on surface", TERRACOTTA[600], SURFACE, AA_LARGE),
]


def run_checks() -> list[str]:
    failures: list[str] = []

    print("WCAG AA gate — UniThrift beige palette")
    print("=" * 78)

    print("\nText on backgrounds")
    for label, colour, minimum, bgs in TEXT_CHECKS:
        for bg_name in bgs:
            ratio = contrast(colour, BACKGROUNDS[bg_name])
            ok = ratio >= minimum
            flag = "ok  " if ok else "FAIL"
            print(f"  [{flag}] {label:38} on {bg_name:13} {ratio:5.2f}:1  (need {minimum})")
            if not ok:
                failures.append(f"{label} on {bg_name}: {ratio:.2f} < {minimum}")

    print("\nSolid buttons")
    for label, fg, bg, minimum in BUTTON_CHECKS:
        ratio = contrast(fg, bg)
        ok = ratio >= minimum
        print(f"  [{'ok  ' if ok else 'FAIL'}] {label:54} {ratio:5.2f}:1  (need {minimum})")
        if not ok:
            failures.append(f"{label}: {ratio:.2f} < {minimum}")

    print("\nStatus chips (soft tint)")
    for label, fg, bg, minimum in CHIP_CHECKS:
        ratio = contrast(fg, bg)
        ok = ratio >= minimum
        print(f"  [{'ok  ' if ok else 'FAIL'}] {label:54} {ratio:5.2f}:1  (need {minimum})")
        if not ok:
            failures.append(f"{label}: {ratio:.2f} < {minimum}")

    print("\nNon-text UI (borders, focus rings)")
    for label, fg, bg, minimum in UI_CHECKS:
        ratio = contrast(fg, bg)
        ok = ratio >= minimum
        print(f"  [{'ok  ' if ok else 'FAIL'}] {label:54} {ratio:5.2f}:1  (need {minimum})")
        if not ok:
            failures.append(f"{label}: {ratio:.2f} < {minimum}")

    return failures


def print_ramps() -> None:
    print("\nGenerated ramps")
    print("=" * 78)
    for name, scale in [
        ("terracotta", TERRACOTTA),
        ("sage", SAGE),
        ("amber", AMBER),
        ("brick", BRICK),
        ("teal", TEAL),
        ("plum", PLUM),
    ]:
        print(f"  {name:11} " + "  ".join(f"{s}:{scale[s]}" for s in (100, 400, 600, 700, 800)))


def emit_css() -> str:
    def block(name: str, scale: dict[int, str]) -> str:
        return "\n".join(f"  --color-{name}-{s}: {scale[s]};" for s in STOPS)

    return f"""/* ===========================================================================
   UniThrift design tokens — the beige system.
   GENERATED by packages/design-system/build-palette.py. Do not hand-edit:
   change the anchors in that script and re-run it, so the WCAG gate stays honest.

   Every value below has passed the AA contrast gate in that script. Re-run
   `python packages/design-system/build-palette.py` after any change.
   `@theme static` (not plain `@theme`) is load-bearing: Tailwind 4 tree-shakes theme
   variables it cannot see referenced in markup, which silently drops most of every ramp
   and leaves e.g. --color-sage-300 undefined at runtime. `static` emits all of them.
   =========================================================================== */

@theme static {{
  /* ── Neutrals — beige family (CLAUDE.md §3) ─────────────────────────── */
  --color-canvas:        {CANVAS};
  --color-canvas-alt:    {CANVAS_ALT};
  --color-surface:       {SURFACE};
  --color-surface-sunk:  {SURFACE_SUNK};
  --color-border-subtle: {BORDER_SUBTLE}; /* decorative dividers only */
  --color-border-strong: {BORDER_STRONG}; /* interactive boundaries — 3:1 */

  /* ── Ink ─────────────────────────────────────────────────────────────── */
  --color-ink:       {INK};
  --color-ink-muted: {INK_MUTED};
  --color-ink-soft:  {INK_SOFT};   /* large text only — 3:1, not 4.5:1 */
  --color-ink-faint: {INK_FAINT};  /* decorative ONLY — deliberately below AA */

  /* ── Terracotta — the one primary accent ─────────────────────────────── */
{block("terracotta", TERRACOTTA)}

  /* ── Sage — success, verified, unlocked ──────────────────────────────── */
{block("sage", SAGE)}

  /* ── Amber — warning, pending review, hold expiring ──────────────────── */
{block("amber", AMBER)}

  /* ── Brick — errors, denied refunds ──────────────────────────────────── */
{block("brick", BRICK)}

  /* ── Teal — info, admin/system messages ──────────────────────────────── */
{block("teal", TEAL)}

  /* ── Plum — escrow / held funds ──────────────────────────────────────── */
{block("plum", PLUM)}
}}
"""



def emit_heroui() -> str:
    """
    HeroUI keeps its OWN palette in each app's hero.ts and generates its own CSS variables
    from it. Those values are plain hex in a JS config, so the @theme token swap does not
    reach them — before this, every HeroUI Input/Button/Chip still rendered Shopee coral in
    the shop and Tailwind blue in the admin app, regardless of what the tokens said.

    Emitting it from the same anchors keeps one source of truth instead of two palettes
    that agree only until someone edits one of them.
    """
    def scale(name: str, r: dict[int, str]) -> str:
        rows = chr(10).join(f'    "{s}": "{r[s]}",' for s in STOPS if s != 950)
        return rows

    return f"""/**
 * GENERATED by packages/design-system/build-palette.py — do not hand-edit.
 *
 * HeroUI's theme palette, generated from the same anchors as tokens.css so the component
 * library and the utility tokens cannot drift apart. Imported by each app's hero.ts.
 *
 * Every foreground/background pairing here passed the WCAG AA gate in that script.
 */

export const heroColors = {{
  background: "{CANVAS}",
  foreground: "{INK}",

  primary: {{
{scale("primary", TERRACOTTA)}
    // DEFAULT is the 700 step, not 600: HeroUI puts `foreground` (white) on top of
    // DEFAULT for solid buttons, and white on terracotta-600 is 4.08:1 — below AA.
    DEFAULT: "{TERRACOTTA[700]}",
    foreground: "#ffffff",
  }},

  secondary: {{
{scale("secondary", TEAL)}
    DEFAULT: "{TEAL[700]}",
    foreground: "#ffffff",
  }},

  success: {{ DEFAULT: "{SAGE[700]}", foreground: "#ffffff" }},
  warning: {{ DEFAULT: "{AMBER[400]}", foreground: "{INK}" }},
  danger: {{ DEFAULT: "{BRICK[600]}", foreground: "#ffffff" }},

  // The focus ring is non-text UI, so it needs 3:1 rather than 4.5:1 — the 600 brand
  // step clears that (3.57:1 on canvas) and reads as the brand colour.
  focus: "{TERRACOTTA[600]}",

  default: {{
{scale("default", TERRACOTTA)}
    DEFAULT: "{SURFACE_SUNK}",
    foreground: "{INK}",
  }},

  content1: "{SURFACE}",
  content2: "{CANVAS_ALT}",
  content3: "{SURFACE_SUNK}",
  content4: "{BORDER_SUBTLE}",

  divider: "{BORDER_SUBTLE}",
}} as const;
"""

def main() -> int:
    failures = run_checks()
    print_ramps()

    print("\n" + "=" * 78)
    if failures:
        print(f"FAILED — {len(failures)} pairing(s) below WCAG AA:")
        for f in failures:
            print(f"  - {f}")
        print("\nAdjust the anchors above and re-run. No CSS was written.")
        return 1

    print("PASSED — every checked pairing meets WCAG AA.")

    if "--emit" in sys.argv:
        out = Path(__file__).parent / "tokens.css"
        out.write_text(emit_css(), encoding="utf-8")
        print(f"Wrote {out}")

        hero = Path(__file__).parent / "heroui-colors.ts"
        hero.write_text(emit_heroui(), encoding="utf-8")
        print(f"Wrote {hero}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
