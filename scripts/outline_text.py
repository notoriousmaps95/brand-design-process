"""Convert a line of text into SVG path data using a font file, so logo
lockups don't depend on the font being installed.

Usage:
  python3 scripts/outline_text.py FONT TEXT SIZE [TRACKING_EM]
Prints JSON: {"d": "...", "width": W, "ascender": A, "descender": D}
(y axis already flipped for SVG; baseline at y=0).
"""
import json
import sys

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont


def outline(font_path, text, size, tracking_em=0.0):
    font = TTFont(font_path)
    glyph_set = font.getGlyphSet()
    cmap = font.getBestCmap()
    upm = font["head"].unitsPerEm
    scale = size / upm
    pen = SVGPathPen(glyph_set, ntos=lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
    x = 0.0
    for ch in text:
        name = cmap.get(ord(ch))
        if name is None:
            raise SystemExit(f"Glyph for {ch!r} not in font")
        glyph = glyph_set[name]
        glyph.draw(TransformPen(pen, (scale, 0, 0, -scale, x, 0)))
        x += glyph.width * scale + tracking_em * size
    x -= tracking_em * size
    hhea = font["hhea"]
    return {
        "d": pen.getCommands(),
        "width": round(x, 2),
        "ascender": round(hhea.ascent * scale, 2),
        "descender": round(-hhea.descent * scale, 2),
    }


if __name__ == "__main__":
    font_path, text, size = sys.argv[1], sys.argv[2], float(sys.argv[3])
    tracking = float(sys.argv[4]) if len(sys.argv) > 4 else 0.0
    print(json.dumps(outline(font_path, text, size, tracking)))
