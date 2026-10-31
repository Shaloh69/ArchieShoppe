"""
Photo-like profile pictures for the shop avatar harness and works spec (Phase 5D).
Reference: design/references/shop/elements/avatar/

No local account has a photo (all 438 have no avatarUrl), and a real person's face may not be
shipped (design/references/README.md, licensing), so the photos the avatar is judged on are
drawn here: a studio backdrop and a head-and-shoulders figure, plus one on near-white to test
the hairline. Deterministic (fixed seeds, fixed PNG/JPEG settings), so baselines stay stable.

    python qa/fixtures/avatar/make_avatars.py

Writes client/shop/public/harness/avatar/*.jpg (served at /harness/avatar/...) and
qa/fixtures/avatar/upload-portrait.png, the file the works spec uploads (600 x 600).
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "client" / "shop" / "public" / "harness" / "avatar"
HERE = Path(__file__).resolve().parent


def backdrop(size, top, bottom, seed):
    """A vertical studio sweep with a soft vignette and grain."""
    rng = np.random.default_rng(seed)
    t = np.linspace(0, 1, size)[:, None, None]
    img = (1 - t) * np.array(top, float) + t * np.array(bottom, float)
    img = np.broadcast_to(img, (size, size, 3)).copy()
    yy, xx = np.mgrid[0:size, 0:size]
    r = np.hypot((xx - size / 2) / (size / 2), (yy - size / 2) / (size / 2))
    img *= (1 - 0.2 * np.clip(r - 0.5, 0, 1))[..., None]
    img += rng.normal(0, 2.0, img.shape)
    return Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))


def portrait(size, top, bottom, skin, hair, shirt, seed):
    img = backdrop(size, top, bottom, seed)
    d = ImageDraw.Draw(img)
    s = size / 600
    # Shoulders, then the neck, the face and the hair over it.
    d.ellipse([90 * s, 430 * s, 510 * s, 820 * s], fill=shirt)
    d.rectangle([262 * s, 330 * s, 338 * s, 460 * s], fill=tuple(int(c * 0.9) for c in skin))
    d.ellipse([195 * s, 150 * s, 405 * s, 395 * s], fill=skin)
    d.chord([180 * s, 120 * s, 420 * s, 330 * s], 180, 360, fill=hair)
    d.ellipse([180 * s, 160 * s, 230 * s, 300 * s], fill=hair)
    d.ellipse([370 * s, 160 * s, 420 * s, 300 * s], fill=hair)
    return img.filter(ImageFilter.GaussianBlur(1.2 * s))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    warm = portrait(600, (214, 196, 170), (176, 150, 120), (226, 186, 150), (52, 38, 30), (64, 92, 110), 7)
    warm.save(OUT / "portrait-warm.jpg", quality=88, optimize=False, progressive=False, subsampling=0)
    light = portrait(600, (252, 251, 249), (240, 238, 234), (205, 160, 125), (30, 24, 20), (236, 234, 230), 11)
    light.save(OUT / "portrait-light.jpg", quality=88, optimize=False, progressive=False, subsampling=0)
    upload = portrait(600, (190, 206, 196), (150, 170, 160), (196, 150, 112), (40, 30, 26), (150, 70, 50), 13)
    upload.save(HERE / "upload-portrait.png", optimize=False)


if __name__ == "__main__":
    main()
