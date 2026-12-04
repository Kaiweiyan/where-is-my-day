"""Builds the Chinese interface font (spec: 介面語言).

Keeps only the characters in src/assets/fonts/ui-chars.txt (written by `npm run strings`) from
JasonHandwriting1 and saves them as a small woff2, plus the list of characters it really holds,
which a test checks against what the interface needs.

Run with `npm run ui-font`. Needs Python with fonttools and brotli; the original font is
downloaded once into node_modules/.cache.
"""

import pathlib
import urllib.request

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
FONTS = ROOT / "src" / "assets" / "fonts"
CHARS = FONTS / "ui-chars.txt"
OUT = FONTS / "jason-handwriting-ui.woff2"
OUT_CHARS = FONTS / "jason-handwriting-ui.chars.txt"

# version 1.48, pinned so the result doesn't change under us
COMMIT = "be933730706aab6fb6a0a7ef7bbd6252834c8ff1"
SOURCE_URL = (
    "https://raw.githubusercontent.com/jasonhandwriting/JasonHandwriting/"
    f"{COMMIT}/JasonHandwriting1.ttf"
)
SOURCE = ROOT / "node_modules" / ".cache" / "ui-font" / f"JasonHandwriting1-{COMMIT[:7]}.ttf"


def main() -> None:
    if not SOURCE.exists():
        SOURCE.parent.mkdir(parents=True, exist_ok=True)
        print(f"Downloading {SOURCE_URL}")
        urllib.request.urlretrieve(SOURCE_URL, SOURCE)

    wanted = CHARS.read_text(encoding="utf-8").strip()
    font = TTFont(SOURCE)
    have = font.getBestCmap()
    kept = "".join(ch for ch in wanted if ord(ch) in have)

    options = subset.Options()
    options.flavor = "woff2"
    options.hinting = False
    options.desubroutinize = True
    options.layout_features = ["*"]
    options.name_IDs = ["*"]  # keeps the copyright and license notice
    subsetter = subset.Subsetter(options)
    subsetter.populate(text=kept)
    subsetter.subset(font)
    subset.save_font(font, str(OUT), options)

    OUT_CHARS.write_text(kept + "\n", encoding="utf-8")
    left_out = "".join(ch for ch in wanted if ord(ch) not in have)
    print(f"{OUT.relative_to(ROOT)}: {len(kept)} characters, {OUT.stat().st_size // 1024} KB")
    if left_out:
        print(f"Not in the font (shown in the fallback font): {left_out}")


if __name__ == "__main__":
    main()
