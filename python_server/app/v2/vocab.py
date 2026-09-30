"""
The vocabulary stage 2 asks CLIP to choose from.

Deliberately generic: what UCLM students plausibly list on a campus
second-hand marketplace, grouped under UniThrift's own real category list
(client/shop/lib/unithrift-mocks.ts: Clothing, Accessories, Shoes, Tech).
It is NOT tuned to any specific evaluation item — a vocabulary that only
works because it lists exactly the test items would be an overfit that fails
on the next real listing.
"""

CLOTHING = [
    "t-shirt", "polo shirt", "dress shirt", "blouse", "hoodie", "sweater",
    "jacket", "denim jacket", "windbreaker", "jeans", "shorts", "trousers",
    "skirt", "dress", "jersey", "uniform", "cardigan", "vest", "coat",
]

ACCESSORIES = [
    "backpack", "tote bag", "sling bag", "wallet", "belt", "cap", "bucket hat",
    "sunglasses", "wristwatch", "bracelet", "necklace", "earrings", "ring",
    "lanyard", "scarf", "umbrella", "water bottle", "tumbler", "keychain",
    "pouch", "hair clip", "id lace",
]

SHOES = [
    "sneakers", "running shoes", "sandals", "slippers", "flip-flops",
    "loafers", "boots", "dress shoes", "rubber shoes", "canvas shoes",
]

TECH = [
    "laptop", "smartphone", "tablet", "earphones", "earbuds", "headphones",
    "phone case", "power bank", "charger", "usb cable", "flash drive",
    "keyboard", "computer mouse", "webcam", "calculator", "smartwatch",
    "speaker", "gaming console", "controller",
]

EQUIPMENT = CLOTHING + ACCESSORIES + SHOES + TECH

NOTHING = [
    "an empty white shelf", "an empty locker", "a plastic bag", "a sheet of paper",
    "a piece of cloth", "a shadow",
]

VOCAB = EQUIPMENT + NOTHING


def prompt(label: str) -> str:
    return f"a photo of a {label}." if not label.startswith(("a ", "an ")) else f"a photo of {label}."
