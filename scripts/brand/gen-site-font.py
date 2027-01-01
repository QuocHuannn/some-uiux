"""The site frame's font: two variable subsets of Mona Sans (OFL 1.1), renamed because "Mona" is a reserved name.

    uv run --with fonttools,brotli scripts/brand/gen-site-font.py <MonaSans[wdth,wght].ttf>

Writes src/fonts/stage-sans-latin.woff2, stage-sans-vietnamese.woff2 (width 75 to 100, weight 400 to 700) and
src/fonts/name-widths.json: how wide each character is at the display weight, in em, at the narrow and the normal end of
the width axis, so the build can tell how wide a name gets (src/lib/grounds.ts). The licence the site ships with them is public/fonts/stage-sans-OFL.txt.
"""
import json
import os
import sys

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

SOURCE = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), "../../src/fonts")
LATIN = list(range(0x20, 0x7F)) + [0xA0, 0xA9, 0xB7, 0xD7, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x2190, 0x2191, 0x2192, 0x2193, 0x2197]
VIETNAMESE = [c for c in range(0xC0, 0x100) if c not in (0xD7, 0xF7)] + [0x102, 0x103, 0x110, 0x111, 0x128, 0x129, 0x168, 0x169, 0x1A0, 0x1A1, 0x1AF, 0x1B0, 0x300, 0x301, 0x303, 0x309, 0x323, 0x20AB] + list(range(0x1EA0, 0x1EFA))
NAME = "Stage Sans"


def rename(font):
    table = font["name"]
    for record in list(table.names):
        if record.nameID in (0, 13, 14):  # the copyright and the licence stay as they are
            continue
        text = record.toUnicode()
        if "Mona" in text:
            table.setName(text.replace("Mona Sans", NAME).replace("MonaSans", "StageSans").replace("Mona", "Stage"), record.nameID, record.platformID, record.platEncID, record.langID)


for part, characters in (("latin", LATIN), ("vietnamese", VIETNAMESE)):
    font = instancer.instantiateVariableFont(TTFont(SOURCE), {"wdth": (75, 100), "wght": (400, 700)})
    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = ["kern", "ccmp", "mark"]
    options.hinting = False
    options.name_IDs = [0, 1, 2, 3, 4, 6, 13, 14, 16, 17]
    job = subset.Subsetter(options)
    job.populate(unicodes=characters)
    job.subset(font)
    rename(font)
    font.flavor = "woff2"
    path = os.path.join(OUT, f"stage-sans-{part}.woff2")
    font.save(path)
    print(path, os.path.getsize(path))

widths = {}
for end, wdth in (("narrow", 75), ("normal", 88)):
    font = instancer.instantiateVariableFont(TTFont(SOURCE), {"wdth": wdth, "wght": 640})
    cmap, metrics, em = font.getBestCmap(), font["hmtx"], font["head"].unitsPerEm
    for c in LATIN + VIETNAMESE:
        if c in cmap and not 0x300 <= c <= 0x323:
            widths.setdefault(chr(c), []).append(round(metrics[cmap[c]][0] / em, 3))
with open(os.path.join(OUT, "name-widths.json"), "w") as f:
    f.write(json.dumps(widths, ensure_ascii=False, separators=(",", ":")) + "\n")
