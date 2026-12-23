#!/usr/bin/env python3
"""Cuts the site's two fonts (src/styles/fonts) out of the larger ones beside this file, whose licences are here too:

  funnel.woff2   Funnel Sans: the letters, figures and signs English text uses
  han.woff2      Noto Sans CJK SC: only the signs of the big Chinese lines, listed in han.txt. A test
                 (src/home/words.test.ts) says when a new heading has a sign it lacks: then run this.

noto-sans-sc.woff2 has the 3,755 most used signs (GB 2312, level 1) and the punctuation. A heading with a rarer sign needs
the whole font, https://github.com/notofonts/noto-cjk.

  npm run build && python3 scripts/art/fonts.py [folder]        into src/styles/fonts, or the folder
  needs fonttools and brotli; the published fonts are from fonttools 4.69.1
"""

import re
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

HERE = Path(__file__).resolve().parent
SITE = HERE.parent.parent
FONTS = SITE / "src/styles/fonts"
TO = Path(sys.argv[1]) if len(sys.argv) > 1 else FONTS
LATIN = "U+20-7E,U+A0,U+A9,U+B7,U+D7,U+2013,U+2014,U+2018,U+2019,U+201C,U+201D,U+2026,U+2190-2193,U+2197,U+2212"


def cut(source, name, *how):
    subset.main([str(source), f"--output-file={TO / name}", "--flavor=woff2", "--layout-features=*", *how])


# The headings of the Chinese home page and the letter's two pages, and what the font has already: a line that shows only
# while sign-up is open is not on every build.
pages = [SITE / "dist/zh" / page / "index.html" for page in ("", "letter/confirm", "letter/unsubscribe")]
headings = [re.sub(r"<[^>]+>", "", h) for page in pages for h in re.findall(r"<h[123]\b[^>]*>(.*?)</h[123]>", page.read_text("utf-8"), re.S)]
signs = "".join(sorted({c for c in "".join(headings) + (FONTS / "han.txt").read_text("utf-8") if c > "⺀"}))
source = HERE / "noto-sans-sc.woff2"
missing = {ord(c) for c in signs} - TTFont(source).getBestCmap().keys()
if missing:
    sys.exit(f"{source.name} has no {''.join(map(chr, sorted(missing)))}")
TO.mkdir(parents=True, exist_ok=True)
cut(HERE / "funnel-sans.woff2", "funnel.woff2", f"--unicodes={LATIN}")
cut(source, "han.woff2", f"--text={signs}", "--no-hinting", "--desubroutinize")
(TO / "han.txt").write_text(signs + "\n", "utf-8")
print(len(signs), "Chinese signs")
