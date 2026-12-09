"""Texto → trazos vectoriales (para imprenta: sin dependencias de fuentes)."""
import math, os, re
R = lambda d: re.sub(r"-?\d+\.\d+", lambda m: f"{float(m.group()):.2f}".rstrip("0").rstrip("."), d)
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
FD = os.path.join(os.path.dirname(__file__), "fonts")
_cache = {}

class Face:
    def __init__(self, file, **axes):
        key = (file, tuple(sorted(axes.items())))
        if key not in _cache:
            f = TTFont(os.path.join(FD, file))
            _cache[key] = instantiateVariableFont(f, axes) if axes else f
        self.f = _cache[key]; self.gs = self.f.getGlyphSet(); self.cmap = self.f.getBestCmap()
        self.upm = self.f["head"].unitsPerEm; self.hm = self.f["hmtx"]
    def adv(self, ch, size, track=0):
        g = self.cmap.get(ord(ch)) or self.cmap.get(ord("?"))
        return self.hm[g][0] * size / self.upm + track
    def width(self, text, size, track=0):
        return sum(self.adv(c, size, track) for c in text) - (track if text else 0)
    def glyph(self, ch, x, y, size, rot=0):
        g = self.cmap.get(ord(ch))
        if g is None: return ""
        pen = SVGPathPen(self.gs); k = size / self.upm
        if rot:
            c, s = math.cos(rot), math.sin(rot)
            t = (k*c, k*s, k*s, -k*c, x, y)  # escala + giro + y invertida
        else:
            t = (k, 0, 0, -k, x, y)
        self.gs[g].draw(TransformPen(pen, t))
        return pen.getCommands()

def text(face, s, x, y, size, fill, anchor="start", track=0, maxw=None):
    w = face.width(s, size, track)
    if maxw and w > maxw:  # compresión horizontal para que quepa
        size *= maxw / w; track *= maxw / w; w = maxw
    if anchor == "middle": x -= w/2
    elif anchor == "end": x -= w
    d = []; cx = x
    for ch in s:
        d.append(face.glyph(ch, cx, y, size)); cx += face.adv(ch, size, track)
    return f'<path fill="{fill}" d="{R("".join(d))}"/>'

def lines(face, rows, x, y, size, lead, fill, **kw):
    return "".join(text(face, r, x, y + i*lead, size, fill, **kw) for i, r in enumerate(rows))

def arc(face, s, cx, cy, r, start_deg, size, fill, track=0):
    """Texto en arco, en sentido horario, empezando en start_deg (0° = derecha, 90° abajo)."""
    d = []; a = math.radians(start_deg)
    for ch in s:
        w = face.adv(ch, size, track); half = (face.adv(ch, size) / 2) / r
        mid = a + half
        gx = cx + r*math.cos(mid); gy = cy + r*math.sin(mid)
        rot = mid + math.pi/2
        # desplazar al borde izquierdo del glifo
        x0 = gx - math.cos(rot)*face.adv(ch, size)/2; y0 = gy - math.sin(rot)*face.adv(ch, size)/2
        d.append(face.glyph(ch, x0, y0, size, rot)); a += w / r
    return f'<path fill="{fill}" d="{R("".join(d))}"/>'
