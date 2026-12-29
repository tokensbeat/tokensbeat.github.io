#!/usr/bin/env python3
"""Draws lock.woff2, a font of one sign: the lock (U+1F512) before a top model's name on the price map, so that it is
the same small one-colour lock on every computer. It is as wide as a letter of the map's type.

  python3 scripts/art/lock.py [folder]        into src/styles/fonts, or the folder
  needs fonttools and brotli
"""

import sys
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

TO = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent.parent / "src/styles/fonts"

pen = TTGlyphPen(None)


def shape(*points):
    """A closed outline: (x, y) is a corner, (x, y, 0) pulls the curve towards it."""
    first, *rest = points
    pen.moveTo(first)
    pull = []
    for point in rest:
        if len(point) == 3:
            pull.append(point[:2])
        else:
            pen.qCurveTo(*pull, point) if pull else pen.lineTo(point)
            pull = []
    pen.closePath()


shape((50, 60), (50, 380), (50, 430, 0), (100, 430), (500, 430), (550, 430, 0), (550, 380), (550, 60), (550, 0, 0), (490, 0), (110, 0), (50, 0, 0), (50, 60))
shape((130, 430), (130, 560), (130, 740, 0), (300, 740), (470, 740, 0), (470, 560), (470, 430), (380, 430), (380, 560), (380, 650, 0), (300, 650), (220, 650, 0), (220, 560), (220, 430))

font = FontBuilder(1000, isTTF=True)
font.setupGlyphOrder([".notdef", "lock"])
font.setupCharacterMap({0x1F512: "lock"})
font.setupGlyf({".notdef": TTGlyphPen(None).glyph(), "lock": pen.glyph()})
font.setupHorizontalMetrics({".notdef": (600, 0), "lock": (600, 50)})
font.setupHorizontalHeader(ascent=800, descent=-200)
font.setupNameTable({"familyName": "Lock", "styleName": "Regular"})
font.setupOS2(sTypoAscender=800, sTypoDescender=-200, usWinAscent=800, usWinDescent=200)
font.setupPost()
font.font.flavor = "woff2"
font.font["head"].created = font.font["head"].modified = 2082844800  # 1 January 1970: the same file every time
font.save(TO / "lock.woff2")
