#!/usr/bin/env python3
"""
Shop palette (Phase 5D, owner ruling 2026-10-30): generator and WCAG gate.
Reference: design/references/shop/theming/palette/

    python packages/design-system/themes/build_shop_palette.py --check   # report, exit 1 on any AA failure
    python packages/design-system/themes/build_shop_palette.py --emit    # also write shop.css + shop.tokens.json

Seven 12-step scales, each step with one job (ref-01, Radix "Understanding the scale"):
  1 app bg  2 subtle bg  3 component bg  4 hovered  5 selected  6 subtle border
  7 element border  8 interactive border (3:1 here, unlike Radix)  9 solid  10 hovered solid
  11 low-contrast text  12 high-contrast text
`paper` is the warm neutral (ref-04, Radix Sand, warmer), its step 12 the ink (ref-02,
Peppercorn-like); `tag` the one loud signature colour, marigold, carrying ink text (ref-02);
the five semantic roles follow ref-03 (Atlassian colour roles). The scrapped palette in
../build-palette.py stays in use by the pages not yet rebuilt; nothing here reuses its names.

Same Lab maths as ../build-palette.py (imported, not copied), so both gates agree.
"""

from __future__ import annotations

import importlib.util
import json
import sys
from pathlib import Path

HERE = Path(__file__).parent
_spec = importlib.util.spec_from_file_location("bp", HERE.parent / "build-palette.py")
bp = importlib.util.module_from_spec(_spec)  # type: ignore[arg-type]
_spec.loader.exec_module(bp)  # type: ignore[union-attr]
contrast, hex_to_rgb, rgb_to_hex, rgb_to_lab, lab_to_rgb = bp.contrast, bp.hex_to_rgb, bp.rgb_to_hex, bp.rgb_to_lab, bp.lab_to_rgb

WHITE = "#ffffff"

# Anchors: step 9 (the solid) of each scale. Chosen by eye against the references, then held
# to the checks below; change an anchor here, never a generated hex.
ANCHORS: dict[str, str] = {
    "paper": "#79746a",      # warm sand grey
    "tag": "#f6be2c",        # marigold price-tag signature (ref-02's role, not its hex)
    "positive": "#2c7a47",   # verified, ready for pickup, approved
    "caution": "#f28c3a",    # pending review, hold expiring: orange (ink text), never the signature yellow
    "critical": "#c4372a",   # rejected, denied, errors
    "notice": "#2e64d1",     # system information, in progress
    "discovery": "#7448cf",  # new: listings, tutorial, features
}

# Lightness per step for steps 1-8 and 10-12 (step 9 is the anchor itself).
LIGHT_L = [99.0, 97.4, 94.6, 91.8, 88.6, 84.6, 78.0, 56.0]
# Share of the anchor's chroma at steps 1-8 (the light end is tinted, not saturated).
LIGHT_C = [0.05, 0.10, 0.18, 0.26, 0.34, 0.44, 0.58, 0.85]
TEXT_L = {11: 41.0, 12: 17.0}
TEXT_C = {11: 0.95, 12: 0.45}

# Per-scale overrides where the general recipe does not fit the hue.
OVERRIDES: dict[str, dict] = {
    # Neutral: the ink is warm and brown, near Peppercorn, not Sand's green-grey.
    "paper": {"chroma_boost": 1.0, "text_c": {11: 1.0, 12: 1.6}, "light_c": [0.55, 0.6, 0.6, 0.6, 0.6, 0.6, 0.6, 0.7]},
    # A yellow solid is light (L ~80): its light steps stay above it except the 3:1 border,
    # and its text steps are browns, the only way a yellow reaches 4.5:1.
    "tag": {"text_l": {11: 40.0, 12: 22.0}, "text_c": {11: 0.75, 12: 0.4}},
}


def in_gamut(lab) -> bool:
    return all(-0.0005 <= c <= 1.0005 for c in lab_to_rgb(lab))


def lab_hex(L: float, a: float, b: float) -> str:
    """Nearest in-gamut colour at this L and hue: chroma is reduced until sRGB can show it."""
    k = 1.0
    while k > 0 and not in_gamut((L, a * k, b * k)):
        k -= 0.01
    return rgb_to_hex(lab_to_rgb((L, a * max(k, 0), b * max(k, 0))))


def scale(name: str, anchor: str) -> dict[int, str]:
    o = OVERRIDES.get(name, {})
    L9, a9, b9 = rgb_to_lab(hex_to_rgb(anchor))
    light_c = o.get("light_c", LIGHT_C)
    steps: dict[int, str] = {}
    for i in range(8):
        steps[i + 1] = lab_hex(LIGHT_L[i], a9 * light_c[i], b9 * light_c[i])
    steps[9] = anchor.lower()
    steps[10] = lab_hex(L9 - 6, a9 * 1.02, b9 * 1.02)
    text_l = {**TEXT_L, **o.get("text_l", {})}
    text_c = {**TEXT_C, **o.get("text_c", {})}
    for s in (11, 12):
        steps[s] = lab_hex(text_l[s], a9 * text_c[s], b9 * text_c[s])
    return steps


SCALES = {name: scale(name, hex_) for name, hex_ in ANCHORS.items()}
INK = SCALES["paper"][12]

# Text on each solid: white where it passes AA on both 9 and 10, otherwise the ink (ref-02:
# dark text on the signature colour).
ON_SOLID = {
    name: WHITE if min(contrast(WHITE, s[9]), contrast(WHITE, s[10])) >= 4.5 else INK for name, s in SCALES.items()
}


def pairs() -> list[tuple[str, str, str, str, float]]:
    """(foreground token, background token, fg hex, bg hex, minimum ratio) the palette promises."""
    out = []
    P = SCALES["paper"]

    def add(fg, bg, fgh, bgh, need):
        out.append((fg, bg, fgh, bgh, need))

    for bg in (1, 2, 3, 4, 5):
        add("paper-12", f"paper-{bg}", P[12], P[bg], 4.5)
    for bg in (1, 2, 3, 4):
        add("paper-11", f"paper-{bg}", P[11], P[bg], 4.5)
    # Non-text: an interactive control's boundary and the focus ring against the backgrounds.
    for bg in (1, 2, 3):
        add("paper-8", f"paper-{bg}", P[8], P[bg], 3.0)
    for name, s in SCALES.items():
        if name == "paper":
            continue
        for bg in ("paper-1", "paper-2"):
            add(f"{name}-11", bg, s[11], P[int(bg[-1])], 4.5)
        for bg in (1, 2, 3, 4, 5):
            add(f"{name}-11", f"{name}-{bg}", s[11], s[bg], 4.5)
        for bg in (3, 4, 5):
            add(f"{name}-12", f"{name}-{bg}", s[12], s[bg], 4.5)
        for bg in (9, 10):
            add(f"on-{name}", f"{name}-{bg}", ON_SOLID[name], s[bg], 4.5)
        add(f"{name}-8", "paper-1", s[8], P[1], 3.0)
        # A light solid that carries ink text (marigold, the caution orange) is a fill, never a
        # boundary on its own: its step 8 is the boundary. A dark solid can stand alone.
        if ON_SOLID[name] == WHITE:
            add(f"{name}-9", "paper-1", s[9], P[1], 3.0)
    add("on-paper", "paper-9", ON_SOLID["paper"], P[9], 4.5)
    add("on-paper", "paper-10", ON_SOLID["paper"], P[10], 4.5)
    return out


def check() -> list[str]:
    failures = []
    for fg, bg, fgh, bgh, need in pairs():
        r = contrast(fgh, bgh)
        if r < need:
            failures.append(f"{fg} on {bg}: {r:.2f} < {need} ({fgh} on {bgh})")
    # Steps must step: each light step darker than the one before (a ramp, not noise).
    for name, s in SCALES.items():
        lum = [bp.relative_luminance(hex_to_rgb(s[i])) for i in range(1, 9)]
        if any(lum[i] <= lum[i + 1] for i in range(7)):
            failures.append(f"{name}: steps 1-8 are not monotonically darker")
    return failures


def emit_css() -> str:
    lines = [
        "/* ===========================================================================",
        "   Shop palette (Phase 5D). GENERATED by themes/build_shop_palette.py: change its",
        "   anchors and re-run --emit, never hand-edit, so the WCAG gate stays honest.",
        "   Reference: design/references/shop/theming/palette/",
        "   Imported by client/shop only. Step jobs: 1 app bg, 2 subtle bg, 3-5 component bg",
        "   (rest/hover/selected), 6-8 borders (8 = interactive, 3:1), 9-10 solid, 11-12 text.",
        "   `static`: Tailwind 4 otherwise drops variables no markup references yet.",
        "   =========================================================================== */",
        "",
        "@theme static {",
    ]
    for name, s in SCALES.items():
        lines.append(f"  /* {name} */")
        for i in range(1, 13):
            lines.append(f"  --color-{name}-{i}: {s[i]};")
        lines.append(f"  --color-on-{name}: {ON_SOLID[name]};")
        lines.append("")
    lines[-1:] = ["}", ""]  # the last scale's trailing blank line closes the block
    return "\n".join(lines)


def emit_json() -> str:
    return json.dumps(
        {
            "scales": SCALES,
            "on": ON_SOLID,
            "pairs": [{"fg": fg, "bg": bg, "fgHex": fh, "bgHex": bh, "min": need, "ratio": round(contrast(fh, bh), 2)} for fg, bg, fh, bh, need in pairs()],
        },
        indent=2,
    ) + "\n"


def main() -> int:
    for name, s in SCALES.items():
        print(f"{name:10} " + " ".join(s[i] for i in range(1, 13)) + f"  on: {ON_SOLID[name]}")
    failures = check()
    print(f"\n{len(pairs())} pairs checked.")
    if failures:
        print(f"FAILED: {len(failures)} below WCAG AA:")
        for f in failures:
            print("  - " + f)
        return 1
    print("PASSED: every pair meets WCAG AA.")
    if "--emit" in sys.argv:
        (HERE / "shop.css").write_text(emit_css(), encoding="utf-8", newline="\n")
        (HERE / "shop.tokens.json").write_text(emit_json(), encoding="utf-8", newline="\n")
        print(f"Wrote {HERE / 'shop.css'} and shop.tokens.json")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
