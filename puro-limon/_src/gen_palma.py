"""Emblema «Palma»: palmera de palmas pinnadas frente a un sol-rodaja de limón, dentro de un arco.
Todo vectorial; el texto se convierte a trazos. Cambia ORIGEN para «100% LIMÓN YUCATECO» si toda la fruta es de Yucatán."""
import math, os
from outline import Face, text
OUT = os.path.join(os.path.dirname(__file__), "..", "logos")
G, D, C = "#C5F52A", "#102B20", "#FFF5DF"
H8 = Face("Archivo.ttf", wght=800, wdth=112); H6 = Face("Archivo.ttf", wght=600, wdth=110)
ORIGEN = "100% LIMÓN MEXICANO"
W, Hh = 240, 300            # lienzo del emblema
AX, AY, AR = 120, 120, 104  # centro y radio del arco superior
ARCH = f"M{AX-AR} {AY}A{AR} {AR} 0 0 1 {AX+AR} {AY}V{Hh-16}H{AX-AR}Z"

def bez(p0, p1, p2, t):
    return ((1-t)**2*p0[0] + 2*(1-t)*t*p1[0] + t*t*p2[0], (1-t)**2*p0[1] + 2*(1-t)*t*p1[1] + t*t*p2[1])

def frond(base, ctrl, tip, col, n=16, maxlen=19, sw=2.3):
    """Palma pinnada: nervio curvo + foliolos a ambos lados que se afinan hacia la punta y cuelgan."""
    o = [f'<path d="M{base[0]:.2f} {base[1]:.2f}Q{ctrl[0]:.2f} {ctrl[1]:.2f} {tip[0]:.2f} {tip[1]:.2f}" fill="none" stroke="{col}" stroke-width="{sw*1.2:.2f}" stroke-linecap="round"/>']
    for i in range(2, n+1):
        t = i / (n + 1)
        x, y = bez(base, ctrl, tip, t)
        x2, y2 = bez(base, ctrl, tip, min(1, t + .02))
        ang = math.atan2(y2 - y, x2 - x)
        L = maxlen * math.sin(math.pi * (0.15 + 0.85*t)) * (1 - .25*t)
        for side in (-1, 1):
            a = ang + side * math.radians(48)
            ex, ey = x + math.cos(a)*L, y + math.sin(a)*L + L*0.35   # gravedad: los foliolos caen
            o.append(f'<path d="M{x:.2f} {y:.2f}Q{x+math.cos(a)*L*.6:.2f} {y+math.sin(a)*L*.6:.2f} {ex:.2f} {ey:.2f}" fill="none" stroke="{col}" stroke-width="{sw:.2f}" stroke-linecap="round"/>')
    return "".join(o)

def palm(col, cut):
    """Tronco segmentado ligeramente curvo + copa de 7 palmas."""
    o = []
    base, top = (108, 284), (128, 118)
    segs = 11
    for i in range(segs):
        t0, t1 = i/segs, (i+1)/segs
        def pt(t):  # curva suave del tronco
            return (base[0] + (top[0]-base[0])*t + math.sin(t*math.pi)*-10, base[1] + (top[1]-base[1])*t)
        (x0, y0), (x1, y1) = pt(t0), pt(t1)
        w0, w1 = 13 - 5*t0, 13 - 5*t1
        o.append(f'<path d="M{x0-w0/2:.2f} {y0:.2f}L{x0+w0/2:.2f} {y0:.2f}L{x1+w1/2+1.2:.2f} {y1+1.2:.2f}L{x1-w1/2-1.2:.2f} {y1+1.2:.2f}Z" fill="{col}"/>')
        o.append(f'<path d="M{x1-w1/2-1.5:.2f} {y1+1.6:.2f}L{x1+w1/2+1.5:.2f} {y1-.4:.2f}" stroke="{cut}" stroke-width="1.3"/>')
    cx, cy = top
    fronds = [((cx, cy), (cx-4, cy-58), (cx-14, cy-76)),    # central, alta
              ((cx, cy), (cx+40, cy-52), (cx+80, cy-22)),
              ((cx, cy), (cx-44, cy-50), (cx-82, cy-18)),
              ((cx, cy), (cx+58, cy-22), (cx+84, cy+30)),
              ((cx, cy), (cx-58, cy-18), (cx-82, cy+36)),
              ((cx, cy), (cx+26, cy+4), (cx+38, cy+52)),
              ((cx, cy), (cx-28, cy+6), (cx-40, cy+50))]
    for b, c, t in fronds:
        o.append(frond(b, c, t, col))
    # racimo: tres limones bajo la copa
    for dx, dy in ((-7, 8), (5, 10), (-1, 17)):
        o.append(f'<circle cx="{cx+dx}" cy="{cy+dy}" r="5.2" fill="{G if cut == D else col}" stroke="{cut}" stroke-width="1.2"/>')
    return "".join(o)

def sun(cx, cy, r, fruit, cut):
    o = [f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fruit}"/>',
         f'<circle cx="{cx}" cy="{cy}" r="{r*.82:.2f}" fill="none" stroke="{cut}" stroke-width="{r*.07:.2f}"/>']
    for i in range(8):
        a = math.radians(-90 + 45*i)
        o.append(f'<line x1="{cx+math.cos(a)*r*.12:.2f}" y1="{cy+math.sin(a)*r*.12:.2f}" x2="{cx+math.cos(a)*r*.82:.2f}" y2="{cy+math.sin(a)*r*.82:.2f}" stroke="{cut}" stroke-width="{r*.05:.2f}" stroke-linecap="round"/>')
    return "".join(o)

def horizon(col, y0=226):
    # bandas: mar / campo, cada vez más finas hacia el horizonte
    o = []; y = Hh - 16
    for h, gap in ((16, 6), (10, 5), (6, 4.5), (3.5, 4), (2, 0)):
        y -= h; o.append(f'<rect x="{AX-AR}" y="{y:.2f}" width="{2*AR}" height="{h}" fill="{col}"/>'); y -= gap
    return "".join(o)

def emblem(frame, sunc, suncut, palmc, horc, outline=None, uid="e"):
    clip = f'<defs><clipPath id="arc{uid}"><path d="{ARCH}"/></clipPath></defs>'
    body = [clip, f'<path d="{ARCH}" fill="{frame}"/>' if frame != "none" else "",
            f'<g clip-path="url(#arc{uid})">', sun(AX, 150, 74, sunc, suncut), horizon(horc), palm(palmc, frame if frame != "none" else "#FFFFFF"), "</g>"]
    if outline:
        body.append(f'<path d="{ARCH}" fill="none" stroke="{outline}" stroke-width="5"/>')
        body.append(f'<path d="M{AX-AR+9} {AY}A{AR-9} {AR-9} 0 0 1 {AX+AR-9} {AY}V{Hh-25}H{AX-AR+9}Z" fill="none" stroke="{outline}" stroke-width="1.6"/>')
    return "".join(body)

def save(name, vb, inner, title, bg=None):
    b = f'<rect x="{vb[0]}" y="{vb[1]}" width="{vb[2]}" height="{vb[3]}" fill="{bg}"/>' if bg else ""
    open(os.path.join(OUT, name), "w", encoding="utf-8").write(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{" ".join(map(str, vb))}" role="img" aria-label="{title}"><title>{title}</title>{b}{inner}</svg>\n')

# 1) Emblema a color: arco verde oscuro, sol-rodaja eléctrico, palmera crema
save("palma-emblema.svg", (0, 0, W, Hh), emblem(D, G, D, C, C, outline=G, uid="a"), "Emblema Palma — color")
# 2) Invertido: arco eléctrico, sol crema, palmera verde oscuro
save("palma-emblema-electrico.svg", (0, 0, W, Hh), emblem(G, C, G, D, D, outline=D, uid="b"), "Emblema Palma — eléctrico")
# 3) Monocromo (1 tinta): para sello de goma, serigrafía, grabado
save("palma-emblema-mono.svg", (0, 0, W, Hh), emblem("#FFFFFF", "#FFFFFF", D, D, D, outline=D, uid="c").replace('fill="#FFFFFF" stroke=', 'fill="#FFFFFF" stroke='), "Emblema Palma — monocromo")

# 4) Insignia con texto: emblema + PURO LIMÓN + origen (para frente de etiqueta, redes, uniformes)
def badge(bg, frame, sunc, suncut, palmc, horc, outline, txt1, txt2, name, title, uid):
    em = emblem(frame, sunc, suncut, palmc, horc, outline, uid)
    import re
    src = open(os.path.join(OUT, "propuesta-a-corte-mono-crema.svg"), encoding="utf-8").read()
    wm = src.split("</title>", 1)[1].rsplit("</svg>", 1)[0]
    wm = re.sub(r"^<rect [^>]*/>", "", wm, count=1); wm = re.sub(r"<text.*?</text>", "", wm, flags=re.S)
    wm = wm.replace(C, "#__1__").replace(D, "#__2__").replace("#__1__", txt1).replace("#__2__", bg)
    k = (W - 16) / 830
    t = (f'<g transform="translate(8 {Hh+14}) scale({k:.4f})">{wm}</g>'
         + f'<rect x="{W/2-60}" y="{Hh+58}" width="120" height="1.6" fill="{txt2}"/>'
         + text(H6, ORIGEN, W/2, Hh+82, 13.5, txt2, anchor="middle", track=2.2, maxw=W-10))
    save(name, (-20, -20, W+40, Hh+124), em + t, title, bg)
badge(D, D, G, D, C, C, G, C, G, "palma-insignia.svg", "Insignia Palma — Puro Limón 100% limón mexicano", "d")
badge(C, D, G, D, C, C, None, D, D, "palma-insignia-crema.svg", "Insignia Palma sobre crema", "e")
print("ok")
