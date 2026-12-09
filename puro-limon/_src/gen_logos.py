"""Genera los logotipos de PURO LIMÓN como SVG vectorial (letras dibujadas a mano en geometría, sin fuentes)."""
import math, os
OUT = os.path.join(os.path.dirname(__file__), "..", "logos")
G, D, C = "#C5F52A", "#102B20", "#FFF5DF"
H, S = 100, 22          # altura de mayúscula y grosor de trazo
TRACK = 9

def f(v): return f"{v:.2f}".rstrip("0").rstrip(".")

def rect(x, y, w, h): return f"M{f(x)} {f(y)}h{f(w)}v{f(h)}h{f(-w)}Z"
def poly(pts, ox): return "M" + "L".join(f"{f(x+ox)} {f(y)}" for x, y in pts) + "Z"

def P(ox, leg=False):
    w, bh = 80, 66; r = bh/2; ri = r-S
    d = (f"M{f(ox)} 0H{f(ox+w-r)}A{f(r)} {f(r)} 0 0 1 {f(ox+w-r)} {f(bh)}H{f(ox+S)}V{H}H{f(ox)}Z"
         f"M{f(ox+S)} {S}H{f(ox+w-r)}A{f(ri)} {f(ri)} 0 0 1 {f(ox+w-r)} {f(bh-S)}H{f(ox+S)}Z")
    parts = [d]
    if leg:
        parts.append(poly([(36, bh-S), (36+S*1.35, bh-S), (w+6, H), (w+6-S*1.35, H)], ox))
        w += 6
    return parts, w

def U(ox):
    w = 80; r = w/2; ri = r-S
    d = (f"M{f(ox)} 0H{f(ox+S)}V{f(H-r)}A{f(ri)} {f(ri)} 0 0 0 {f(ox+w-S)} {f(H-r)}V0H{f(ox+w)}"
         f"V{f(H-r)}A{f(r)} {f(r)} 0 0 1 {f(ox)} {f(H-r)}Z")
    return [d], w

def L(ox): w = 66; return [rect(ox, 0, S, H-S) , rect(ox, H-S, w, S)], w
def I(ox): return [rect(ox, 0, S, H)], S
def N(ox):
    w = 84
    return [rect(ox, 0, S, H), rect(ox+w-S, 0, S, H), poly([(0, 0), (S*1.3, 0), (w, H), (w-S*1.3, H)], ox)], w
def M(ox):
    w = 106; m = w/2
    return [rect(ox, 0, S, H), rect(ox+w-S, 0, S, H),
            poly([(0, 0), (S*1.3, 0), (m, 58), (w-S*1.3, 0), (w, 0), (m+S*0.6, 84), (m-S*0.6, 84)], ox)], w
def O_ring(ox):
    r = H/2; ri = r-S; cx = ox+r
    d = (f"M{f(cx-r)} {r}A{r} {r} 0 1 0 {f(cx+r)} {r}A{r} {r} 0 1 0 {f(cx-r)} {r}Z"
         f"M{f(cx-ri)} {r}A{ri} {ri} 0 1 1 {f(cx+ri)} {r}A{ri} {ri} 0 1 1 {f(cx-ri)} {r}Z")
    return [d], H

def slice_svg(cx, cy, r, fruit, cut, n=6, rot=-90):
    """Rodaja de limón geométrica: disco + anillo de cáscara + gajos radiales."""
    s = [f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{f(r)}" fill="{fruit}"/>']
    sw = r*0.13
    s.append(f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{f(r*0.78)}" fill="none" stroke="{cut}" stroke-width="{f(sw)}"/>')
    for i in range(n):
        a = math.radians(rot + i*360/n)
        s.append(f'<line x1="{f(cx)}" y1="{f(cy)}" x2="{f(cx+math.cos(a)*r*0.78)}" y2="{f(cy+math.sin(a)*r*0.78)}" stroke="{cut}" stroke-width="{f(sw)}" stroke-linecap="round"/>')
    return "".join(s)

def leaf(x, y, size, fill, angle=0):
    # hoja = lente de dos arcos; base en (x,y)
    k = size
    return (f'<path transform="translate({f(x)} {f(y)}) rotate({angle})" '
            f'd="M0 0C0 {-k*0.55} {k*0.45} {-k} {k} {-k}C{k} {-k*0.45} {k*0.55} 0 0 0Z" fill="{fill}"/>')

def build(word, slices, fruit, cut, accent_leaf=False):
    """Devuelve (svg_body, ancho). slices=True dibuja las O como rodajas."""
    x, body = 0, []
    for ch in word:
        if ch == " ":
            x += 34; continue
        if ch in "OÓ":
            if slices:
                body.append(slice_svg(x+H/2, H/2, H/2, fruit, cut))
            else:
                parts, _ = O_ring(x)
                body += [f'<path fill="{fruit}" fill-rule="evenodd" d="{p}"/>' for p in parts]
            if ch == "Ó":
                body.append(leaf(x+H/2-6, -10, 34, fruit if not slices else fruit, 0))
            x += H + TRACK; continue
        fn = {"P": lambda o: P(o), "R": lambda o: P(o, True), "U": U, "L": L, "I": I, "M": M, "N": N}[ch]
        parts, w = fn(x)
        body += [f'<path fill="{fruit}" fill-rule="evenodd" d="{p}"/>' for p in parts]
        x += w + TRACK
    return "".join(body), x - TRACK

def svg(vb, inner, title, bg=None):
    w, h = vb[2], vb[3]
    b = f'<rect x="{f(vb[0])}" y="{f(vb[1])}" width="{f(w)}" height="{f(h)}" fill="{bg}"/>' if bg else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{" ".join(f(v) for v in vb)}" role="img" aria-label="{title}">'
            f"<title>{title}</title>{b}{inner}</svg>\n")

def save(name, s):
    with open(os.path.join(OUT, name), "w", encoding="utf-8") as fh: fh.write(s)

TAG = "LA FRESCURA TIENE CARÁCTER"
FONT = "font-family=\"'Archivo','Archivo Expanded','Helvetica Neue',Arial,sans-serif\""

# ---------- PROPUESTA A · «CORTE» — una línea, las O son rodajas, la tilde es hoja ----------
def prop_a(fruit, cut, bg, name, title, tag_color):
    body, w = build("PURO LIMÓN", True, fruit, cut)
    pad = 40
    tag = (f'<text x="{f(w/2)}" y="{H+62}" text-anchor="middle" {FONT} font-size="26" font-weight="600" '
           f'letter-spacing="13" fill="{tag_color}">{TAG}</text>')
    save(name, svg((-pad, -60, w+2*pad, H+150), body+tag, title, bg))
    return w
prop_a(G, D, D, "propuesta-a-corte.svg", "Puro Limón — Propuesta A «Corte»", C)
prop_a(D, C, C, "propuesta-a-corte-positivo.svg", "Puro Limón — Propuesta A positivo", D)
prop_a(D, "#FFFFFF", None, "propuesta-a-corte-mono-oscuro.svg", "Puro Limón — Propuesta A monocromo", D)
prop_a("#000000", "#FFFFFF", None, "propuesta-a-corte-mono-negro.svg", "Puro Limón — Propuesta A negro", "#000000")
prop_a(C, D, D, "propuesta-a-corte-mono-crema.svg", "Puro Limón — Propuesta A crema sobre verde", C)

# ---------- PROPUESTA B · «CARÁCTER» — apilado, corte stencil diagonal, acento de rodaja ----------
def prop_b(fruit, bg, cutcol, name, title):
    l1, w1 = build("PURO", False, fruit, None)
    l2, w2 = build("LIMÓN", False, fruit, None)
    W = max(w1, w2); gap = 30
    # máscara stencil: franja diagonal a 62° que «corta» cada letra (gesto de cuchillo)
    stripes = "".join(
        f'<rect x="{x}" y="-120" width="7" height="420" fill="#000" transform="rotate(28 {x} 100)"/>'
        for x in range(42, int(W)+60, 96))
    mask = (f'<defs><mask id="stencil" maskUnits="userSpaceOnUse" x="-80" y="-120" width="{W+200}" height="420">'
            f'<rect x="-80" y="-120" width="{W+200}" height="420" fill="#fff"/>{stripes}</mask></defs>')
    text = f'<g mask="url(#stencil)">{l1}<g transform="translate(0 {H+gap+20})">{l2}</g></g>'
    bar = f'<rect x="{f(w1+18)}" y="{H-S}" width="{S}" height="{S}" fill="{G if bg==D else fruit}"/>'  # punto final: «Puro.»
    tag = (f'<text x="0" y="{2*H+gap+20+56}" {FONT} font-size="25" font-weight="600" textLength="{f(W)}" lengthAdjust="spacing" '
           f'fill="{fruit}">{TAG}</text>')
    save(name, svg((-40, -70, W+80, 2*H+gap+20+150), mask+text+bar+tag, title, bg))
prop_b(C, D, D, "propuesta-b-caracter.svg", "Puro Limón — Propuesta B «Carácter»")
prop_b(D, G, G, "propuesta-b-caracter-electrico.svg", "Puro Limón — Propuesta B sobre verde eléctrico")
prop_b(D, None, None, "propuesta-b-caracter-mono.svg", "Puro Limón — Propuesta B monocromo")

# ---------- PROPUESTA C · «SELLO» — monograma P-limón en sello de exportación ----------
def monogram(cx, cy, k, fruit, cut, leafc):
    # P geométrica: asta + rodaja como panza
    st = 26*k; r = 46*k
    return (f'<rect x="{f(cx-70*k)}" y="{f(cy-60*k)}" width="{f(st)}" height="{f(150*k)}" fill="{fruit}"/>'
            + slice_svg(cx-70*k+st+r-6*k, cy-60*k+r, r, fruit, cut)
            + leaf(cx-70*k+st+2*r-14*k, cy-60*k+10*k, 30*k, leafc, 0))

def prop_c(ring, inner, fruit, cut, leafc, txt, name, title, bg=None):
    R = 200; cx = cy = 220
    ringtxt = "PURO LIMÓN · MÉXICO · EXPORT · "
    s = (f'<defs><path id="arc" d="M{cx-150} {cy}A150 150 0 1 1 {cx+150} {cy}A150 150 0 1 1 {cx-150} {cy}"/></defs>'
         f'<circle cx="{cx}" cy="{cy}" r="{R}" fill="{ring}"/>'
         f'<circle cx="{cx}" cy="{cy}" r="{R-78}" fill="{inner}"/>'
         f'<circle cx="{cx}" cy="{cy}" r="{R-14}" fill="none" stroke="{txt}" stroke-width="3"/>'
         f'<text {FONT} font-size="30" font-weight="700" letter-spacing="13" fill="{txt}">'
         f'<textPath href="#arc" startOffset="0">{ringtxt}</textPath></text>'
         + monogram(cx+6, cy-12, 1.05, fruit, cut, leafc))
    save(name, svg((0, 0, 440, 440), s, title, bg))
prop_c(D, G, D, G, D, C, "propuesta-c-sello.svg", "Puro Limón — Propuesta C «Sello»")
prop_c(G, D, G, D, C, D, "propuesta-c-sello-invertido.svg", "Puro Limón — Propuesta C invertido")
prop_c("#000", "#fff", "#000", "#fff", "#000", "#fff", "propuesta-c-sello-mono.svg", "Puro Limón — Propuesta C monocromo")

# Wordmark horizontal de C (sello + logotipo) para uso web
body, w = build("PURO LIMÓN", False, D, None)
lock = (f'<g transform="translate(0 -10) scale(.55)">' + open(os.path.join(OUT, "propuesta-c-sello.svg")).read().split("</title>")[1].replace("</svg>", "") + "</g>"
        + f'<g transform="translate(280 52) scale(.82)">{body}</g>'
        + f'<text x="282" y="186" {FONT} font-size="22" font-weight="600" letter-spacing="9" fill="{D}">{TAG}</text>')
save("propuesta-c-horizontal.svg", svg((-10, -20, 280+w*0.82+40, 260), lock, "Puro Limón — Propuesta C horizontal", C))
print("ok", w)
