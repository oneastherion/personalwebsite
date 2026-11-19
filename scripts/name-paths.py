"""Outline the name in Big Shoulders Display Black for the intro, so the camera can fly through the A in JUAN
at any zoom and stay vector-sharp. Writes src/motion/namePaths.json:
  { lines: [{ d, width }], em, ascent, descent, counter: [[x, y], ...] }
Units are font units; line 2 is laid out below line 1 by `gap` ems. The counter is the inner triangle of the
A in JUAN, in line-1 coordinates (y down)."""
import json
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.transformPen import TransformPen

SRC = 'node_modules/@fontsource-variable/big-shoulders-display/files/big-shoulders-display-latin-wght-normal.woff2'
font = TTFont(SRC)
font = instantiateVariableFont(font, {'wght': 900})
cmap = font.getBestCmap()
gs = font.getGlyphSet()
hmtx = font['hmtx']
upm = font['head'].unitsPerEm
asc = font['hhea'].ascent
desc = font['hhea'].descent
cap = getattr(font['OS/2'], 'sCapHeight', 0) or int(upm * 0.7)


def kern(a, b):
    # GPOS pair kerning, format 1 and 2, first lookup that matches
    if 'GPOS' not in font:
        return 0
    gpos = font['GPOS'].table
    for lookup in gpos.LookupList.Lookup:
        for st in lookup.SubTable:
            if lookup.LookupType == 9:
                st = st.ExtSubTable
            if getattr(st, 'LookupType', lookup.LookupType) != 2 and lookup.LookupType not in (2, 9):
                continue
            if not hasattr(st, 'Format'):
                continue
            cov = st.Coverage.glyphs
            if a not in cov:
                continue
            if st.Format == 1:
                ps = st.PairSet[cov.index(a)]
                for rec in ps.PairValueRecord:
                    if rec.SecondGlyph == b and rec.Value1 and getattr(rec.Value1, 'XAdvance', 0):
                        return rec.Value1.XAdvance
            elif st.Format == 2:
                c1 = st.ClassDef1.classDefs.get(a, 0)
                c2 = st.ClassDef2.classDefs.get(b, 0)
                v = st.Class1Record[c1].Class2Record[c2].Value1
                if v and getattr(v, 'XAdvance', 0):
                    return v.XAdvance
    return 0


def outline(text, tracking):
    pen = SVGPathPen(gs)
    x = 0
    names = [cmap[ord(c)] for c in text]
    boxes = []
    for i, g in enumerate(names):
        # flip y so the path is in screen orientation (y down), baseline at y = 0
        tp = TransformPen(pen, (1, 0, 0, -1, x, 0))
        gs[g].draw(tp)
        boxes.append((g, x))
        x += hmtx[g][0] + tracking
        if i + 1 < len(names):
            x += kern(g, names[i + 1])
    return pen.getCommands(), x - tracking, boxes


def counter_of(glyph, x0):
    # the A's inner contour: the contour with the smallest area
    rec = RecordingPen()
    gs[glyph].draw(rec)
    contours, cur = [], []
    for op, args in rec.value:
        if op == 'moveTo':
            cur = [args[0]]
        elif op in ('lineTo',):
            cur.append(args[0])
        elif op in ('qCurveTo', 'curveTo'):
            cur.extend(args)
        elif op in ('closePath', 'endPath'):
            if cur:
                contours.append(cur)
            cur = []

    def area(c):
        return abs(sum(c[i][0] * c[(i + 1) % len(c)][1] - c[(i + 1) % len(c)][0] * c[i][1] for i in range(len(c))) / 2)

    inner = min(contours, key=area)
    return [[x0 + px, -py] for px, py in inner]


line1, w1, boxes1 = outline('JUAN', int(upm * 0.02))
line2, w2, _ = outline('GONZALEZ FLORES', int(upm * 0.01))
a_glyph, a_x = boxes1[2]
counter = counter_of(a_glyph, a_x)
out = {
    'em': upm, 'ascent': asc, 'descent': desc, 'cap': cap,
    'lines': [{'d': line1, 'width': w1}, {'d': line2, 'width': w2}],
    'counter': counter,
}
json.dump(out, open('src/motion/namePaths.json', 'w'))
print('cap', cap, 'w1', w1, 'w2', w2, 'counter points', len(counter), counter)
