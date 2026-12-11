#!/usr/bin/env python3
"""
vibe-motion-kit // True 3D Beveled Typography Glyph Extractor (CJK + Latin)

Extracts exact vector Bezier contours ONLY for the characters used in your scene
from any .ttf/.otf font file via `fontTools`, outputting a compact JSON file
ready for Three.js `THREE.Shape` -> `THREE.ExtrudeGeometry`.

Usage:
    python tools/font_to_3d_glyphs.py --font "C:/Windows/Fonts/NotoSansSC-VF.ttf" \
        --text "VIBE MOTION 2027 创意技术" --out assets/glyphs.json
"""

import argparse
import json
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import RecordingPen


def extract_glyphs(font_path: str, text: str) -> dict:
    font = TTFont(font_path)
    cmap = font.getBestCmap()
    glyph_set = font.getGlyphSet()
    upm = font["head"].unitsPerEm
    hmtx = font["hmtx"].metrics

    unique_chars = sorted(set(text))
    glyphs = {}

    for ch in unique_chars:
        code = ord(ch)
        gname = cmap.get(code)
        if not gname or gname not in glyph_set:
            continue
        pen = RecordingPen()
        glyph_set[gname].draw(pen)
        adv_w, _ = hmtx[gname]

        cmds = []
        for op, pts in pen.value:
            norm_pts = [[round(x / upm, 5), round(y / upm, 5)] for (x, y) in pts]
            cmds.append([op, norm_pts])

        glyphs[ch] = {
            "advance": round(adv_w / upm, 5),
            "cmds": cmds,
        }

    return {
        "unitsPerEm": upm,
        "glyphs": glyphs,
    }


def main():
    parser = argparse.ArgumentParser(description="Extract compact 3D glyph contours for Three.js ExtrudeGeometry")
    parser.add_argument("--font", required=True, help="Path to .ttf or .otf font file")
    parser.add_argument("--text", required=True, help="Characters to extract")
    parser.add_argument("--out", required=True, help="Output JSON path")
    args = parser.parse_args()

    data = extract_glyphs(args.font, args.text)
    with open(args.out, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    print(f"Extracted {len(data['glyphs'])} glyphs -> {args.out}")


if __name__ == "__main__":
    main()
