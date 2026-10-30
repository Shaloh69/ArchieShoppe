"""
Photo-like fixtures for the shop imagery harness and works spec (Phase 5D).
Reference: design/references/shop/theming/imagery/

The local DB has no real item photos (217 of 224 items have none, the rest are 1 x 1 seed
pixels), and reference photos may not be shipped (design/references/README.md, licensing),
so the photos the imagery treatment is judged on are drawn here: soft studio backdrops, a
product shape, a contact shadow and a little sensor grain. Deterministic (fixed seeds, fixed
JPEG settings), so the visual baselines stay stable.

    python qa/fixtures/imagery/make_photos.py

Writes client/shop/public/harness/imagery/*.jpg (served at /harness/imagery/...) and copies
the 3:4 shot to qa/fixtures/imagery/upload-3x4.jpg, the file the works spec uploads.
"""

import shutil
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "client" / "shop" / "public" / "harness" / "imagery"


def backdrop(w, h, top, bottom, seed):
    """A vertical gradient with a soft vignette and grain: a sweep of paper or a tabletop."""
    rng = np.random.default_rng(seed)
    t = np.linspace(0, 1, h)[:, None, None]
    img = (1 - t) * np.array(top, float) + t * np.array(bottom, float)
    img = np.broadcast_to(img, (h, w, 3)).copy()
    yy, xx = np.mgrid[0:h, 0:w]
    r = np.hypot((xx - w / 2) / (w / 2), (yy - h / 2) / (h / 2))
    img *= (1 - 0.18 * np.clip(r - 0.55, 0, 1))[..., None]
    img += rng.normal(0, 2.2, img.shape)
    return Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))


def shadow(img, box, blur, alpha):
    layer = Image.new("L", img.size, 0)
    ImageDraw.Draw(layer).ellipse(box, fill=alpha)
    layer = layer.filter(ImageFilter.GaussianBlur(blur))
    dark = Image.new("RGB", img.size, (40, 32, 24))
    img.paste(dark, (0, 0), layer)


def shade(img, shape_mask, light, dark, angle_x=True):
    """Fill a mask with a left-to-right (or top-down) light falloff: a lit, rounded object."""
    w, h = img.size
    t = np.linspace(0, 1, w if angle_x else h)
    t = t[None, :, None] if angle_x else t[:, None, None]
    fill = (1 - t) * np.array(light, float) + t * np.array(dark, float)
    fill = np.broadcast_to(fill, (h, w, 3))
    img.paste(Image.fromarray(fill.astype(np.uint8)), (0, 0), shape_mask)


def mask(size, draw_fn, blur=1.2):
    m = Image.new("L", size, 0)
    draw_fn(ImageDraw.Draw(m))
    return m.filter(ImageFilter.GaussianBlur(blur))


def jacket_3x4():
    """A denim jacket hung on a hook against a warm wall: the well-lit 3:4 phone shot."""
    w, h = 1200, 1600
    img = backdrop(w, h, (236, 226, 210), (214, 200, 180), 1)
    shadow(img, (300, 1380, 900, 1470), 40, 90)
    body = mask((w, h), lambda d: d.polygon([(380, 360), (820, 360), (900, 520), (880, 1380), (320, 1380), (300, 520)], fill=255))
    shade(img, body, (92, 124, 168), (46, 66, 104))
    sleeves = mask((w, h), lambda d: (d.polygon([(300, 520), (380, 360), (300, 400), (180, 900), (230, 1180), (300, 1150)], fill=255),
                                       d.polygon([(900, 520), (820, 360), (900, 400), (1020, 900), (970, 1180), (900, 1150)], fill=255)))
    shade(img, sleeves, (78, 108, 150), (40, 58, 92))
    d = ImageDraw.Draw(img)
    d.polygon([(520, 360), (600, 470), (680, 360)], fill=(232, 222, 206))  # collar opening
    d.line([(600, 470), (600, 1380)], fill=(30, 44, 74), width=6)  # placket
    for y in range(560, 1340, 130):
        d.ellipse((616, y, 640, y + 24), fill=(196, 160, 96))  # copper buttons
    d.line([(560, 250), (600, 360), (640, 250)], fill=(90, 70, 50), width=8)  # hanger
    d.ellipse((585, 225, 615, 255), outline=(90, 70, 50), width=8)
    return img.filter(ImageFilter.GaussianBlur(0.6))


def sneaker_4x3():
    """A sneaker on a bedsheet, shot landscape: cropped into 3:4 by cover, matted by contain."""
    w, h = 1600, 1200
    img = backdrop(w, h, (226, 228, 230), (200, 202, 206), 2)
    shadow(img, (300, 780, 1340, 900), 30, 110)
    sole = mask((w, h), lambda d: d.rounded_rectangle((300, 720, 1330, 830), radius=50, fill=255))
    shade(img, sole, (246, 244, 238), (214, 210, 200), angle_x=False)
    upper = mask((w, h), lambda d: d.polygon([(330, 730), (420, 470), (760, 400), (980, 560), (1300, 650), (1320, 730)], fill=255))
    shade(img, upper, (200, 72, 52), (140, 44, 34))
    d = ImageDraw.Draw(img)
    for i in range(5):
        x = 560 + i * 60
        d.line([(x, 470 + i * 6), (x + 50, 520 + i * 6)], fill=(250, 248, 240), width=10)  # laces
    d.arc((440, 520, 900, 900), 200, 300, fill=(250, 248, 240), width=16)  # swoosh-free stripe
    return img.filter(ImageFilter.GaussianBlur(0.6))


def mug_white():
    """A white mug on a white sweep: the photo that loses its edge without the hairline."""
    w, h = 1200, 1200
    img = backdrop(w, h, (252, 252, 250), (244, 244, 241), 3)
    shadow(img, (330, 880, 870, 960), 30, 60)
    body = mask((w, h), lambda d: d.rounded_rectangle((380, 380, 800, 920), radius=40, fill=255))
    shade(img, body, (255, 255, 255), (222, 222, 218))
    d = ImageDraw.Draw(img)
    d.arc((720, 480, 940, 780), 270, 90, fill=(232, 232, 228), width=44)  # handle
    d.ellipse((380, 350, 800, 420), fill=(236, 236, 232))  # rim
    d.ellipse((396, 360, 784, 410), fill=(120, 86, 60))  # coffee
    return img.filter(ImageFilter.GaussianBlur(0.6))


def phone_9x16():
    """A tall phone-screenshot-shaped photo of a calculator: contain shows it whole on the mat."""
    w, h = 1080, 1920
    img = backdrop(w, h, (60, 58, 56), (34, 33, 32), 4)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((180, 220, 900, 1700), radius=60, fill=(28, 28, 30))
    d.rounded_rectangle((240, 300, 840, 620), radius=16, fill=(170, 186, 150))  # LCD
    d.text((300, 420), "12,480.00", fill=(30, 40, 26))
    for r in range(5):
        for c in range(4):
            x, y = 250 + c * 150, 700 + r * 190
            d.rounded_rectangle((x, y, x + 120, y + 150), radius=20, fill=(214, 120, 64) if c == 3 else (70, 70, 74))
    return img.filter(ImageFilter.GaussianBlur(0.5))


def capture_4x3():
    """What the kiosk's USB camera sees on drop-off: a book in a locker, dim and grainy, 4:3."""
    w, h = 1280, 960
    img = backdrop(w, h, (92, 96, 98), (58, 60, 62), 5)
    d = ImageDraw.Draw(img)
    d.polygon([(0, 960), (180, 640), (1100, 640), (1280, 960)], fill=(74, 76, 78))  # locker floor
    shadow(img, (380, 760, 940, 860), 24, 120)
    d.polygon([(400, 720), (520, 600), (980, 640), (880, 790)], fill=(148, 54, 44))  # book cover
    d.polygon([(400, 720), (880, 790), (880, 820), (400, 750)], fill=(226, 218, 200))  # pages
    noise = np.random.default_rng(6).normal(0, 7, (h, w, 3))
    arr = np.clip(np.asarray(img, float) + noise, 0, 255).astype(np.uint8)
    return Image.fromarray(arr)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    shots = {
        "jacket-3x4.jpg": jacket_3x4(),
        "sneaker-4x3.jpg": sneaker_4x3(),
        "mug-white-1x1.jpg": mug_white(),
        "calculator-9x16.jpg": phone_9x16(),
        "capture-4x3.jpg": capture_4x3(),
    }
    for name, im in shots.items():
        im.save(OUT / name, "JPEG", quality=86, optimize=True, progressive=False, subsampling=2)
        print(f"{OUT / name}  {im.size[0]}x{im.size[1]}")
    shutil.copyfile(OUT / "jacket-3x4.jpg", Path(__file__).parent / "upload-3x4.jpg")


if __name__ == "__main__":
    main()
