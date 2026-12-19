"""Generate optical vertical offsets for Arabic quiz glyphs from the bundled fonts.

Run with Pillow (RAQM support): python tools/gen-letter-metrics.py
Offsets are in em, relative to the center of the font's natural line box.
"""
import json
from pathlib import Path

from PIL import ImageFont, features

ROOT = Path(__file__).resolve().parent.parent
if not features.check("raqm"):
    raise RuntimeError("Pillow must support RAQM for Arabic shaping")

letters = [item["c"] for item in json.loads((ROOT / "data/letters.json").read_text())]
zwj = "\u200d"
fonts = ["ScheherazadeNew-Regular", "ScheherazadeNew-Medium", "Amiri-Regular", "Amiri-Bold"]
metrics = {}
for name in fonts:
    font = ImageFont.truetype(str(ROOT / "assets/fonts" / (name + ".ttf")), size=1000)
    ascent, descent = font.getmetrics()
    offsets = {}
    for letter in letters:
        for glyph in (letter, letter + zwj, zwj + letter + zwj, zwj + letter):
            _, top, _, bottom = font.getbbox(glyph, anchor="ls", direction="rtl")
            # The 1.4-em quiz frame accommodates every shaped letter with margin.
            assert bottom - top < 1400, (name, glyph)
            offsets[glyph] = round(-(ascent - descent + top + bottom) / 2000, 4)
    metrics[name] = offsets
(ROOT / "data/letter-metrics.json").write_text(json.dumps(metrics, ensure_ascii=False, indent=2) + "\n")
