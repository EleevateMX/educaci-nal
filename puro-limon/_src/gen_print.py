"""PURO LIMÓN · Jugo de limón congelado — 3 etiquetas listas para imprenta.
Unidades en milímetros. Sangrado 3 mm. Todo el texto convertido a trazos (no requiere fuentes)."""
import os, re, math
from outline import Face, text, lines, arc
B = os.path.join(os.path.dirname(__file__), "..")
OUT = os.path.join(B, "imprenta")
G, D, C, W = "#C5F52A", "#102B20", "#FFF5DF", "#FFFFFF"
BLEED = 3
H9 = Face("Archivo.ttf", wght=900, wdth=125)   # titulares expandidos
H8 = Face("Archivo.ttf", wght=800, wdth=112)
H6 = Face("Archivo.ttf", wght=600, wdth=100)
T4 = Face("Inter.ttf", wght=400, opsz=14)
T6 = Face("Inter.ttf", wght=600, opsz=14)
PT = 0.3528  # 1 pt en mm

def logo_body(name, uid):
    s = open(os.path.join(B, "logos", name), encoding="utf-8").read()
    vb = [float(v) for v in re.search(r'viewBox="([^"]+)"', s).group(1).split()]
    body = s.split("</title>", 1)[1].rsplit("</svg>", 1)[0]
    body = re.sub(r"^<rect [^>]*/>", "", body, count=1)          # sin fondo
    body = re.sub(r"<text.*?</text>", "", body, flags=re.S)       # sin texto vivo
    body = re.sub(r"<defs><path id=\"arc\".*?</defs>", "", body)
    for a in ("stencil", "m"):
        body = body.replace(f'id="{a}"', f'id="{a}{uid}"').replace(f"url(#{a})", f"url(#{a}{uid})")
    return body, vb

def place(name, x, y, w, uid, recolor=None, crop_h=None):
    body, (vx, vy, vw, vh) = logo_body(name, uid)
    if recolor:
        for a, b in recolor.items(): body = body.replace(a, b)
    k = w / vw
    return f'<g transform="translate({x:.2f} {y:.2f}) scale({k:.5f}) translate({-vx} {-vy})">{body}</g>'

# ---- símbolo de campaña: «rodaja congelada» — los 6 gajos terminan en cristal de hielo ----
def frozen_slice(cx, cy, r, fruit, line, sw=None):
    sw = sw or r*0.12; o = [f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fruit}"/>',
         f'<circle cx="{cx}" cy="{cy}" r="{r*0.8:.3f}" fill="none" stroke="{line}" stroke-width="{sw:.3f}"/>']
    g = [f'<g stroke="{line}" stroke-width="{sw:.3f}" stroke-linecap="round" fill="none">']
    for i in range(6):
        a = math.radians(-90 + i*60); ca, sa = math.cos(a), math.sin(a)
        g.append(f'<path d="M{cx} {cy}L{cx+ca*r*0.8:.3f} {cy+sa*r*0.8:.3f}"/>')
        for t, L in ((0.5, 0.15),):   # rama de cristal: «la rodaja se congela»
            px, py = cx+ca*r*t, cy+sa*r*t
            for s in (-1, 1):
                b = a + s*math.radians(45)
                g.append(f'<path stroke-width="{sw*0.7:.3f}" d="M{px:.3f} {py:.3f}L{px+math.cos(b)*r*L:.3f} {py+math.sin(b)*r*L:.3f}"/>')
    g.append("</g>")
    return "".join(o + g)

def snow_pattern(pid, col, size=9):
    s = size; r = s*0.22
    arms = "".join(f'<path d="M{s/2} {s/2}L{s/2+r*math.cos(math.radians(a)):.2f} {s/2+r*math.sin(math.radians(a)):.2f}"/>' for a in range(0, 360, 60))
    return (f'<pattern id="{pid}" width="{s}" height="{s}" patternUnits="userSpaceOnUse" patternTransform="rotate(-20)">'
            f'<g stroke="{col}" stroke-width="{s*0.04:.2f}" stroke-linecap="round">{arms}</g></pattern>')

def save(name, tw, th, art, title, guides, frame=True):
    """Archivo de impresión: lienzo = corte + sangrado. Variante -guia con línea de corte y zona segura."""
    w, h = tw + 2*BLEED, th + 2*BLEED
    head = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}mm" height="{h}mm" viewBox="{-BLEED} {-BLEED} {w} {h}">'
            f'<title>{title}</title>')
    clean = re.sub(r'<g class="solo-guia">(?:(?!<g class).)*?</g>', "", art, flags=re.S)
    open(os.path.join(OUT, name + ".svg"), "w", encoding="utf-8").write(head + clean + "</svg>\n")
    g = (f'<g fill="none" stroke-width="0.25">'
         + (f'<rect x="0" y="0" width="{tw}" height="{th}" stroke="#FF00FF"/>'
            f'<rect x="3" y="3" width="{tw-6}" height="{th-6}" stroke="#00AEEF" stroke-dasharray="1.5 1"/>' if frame else "")
         + guides + '</g>'
         + text(T6, "CORTE (magenta) · ZONA SEGURA 3 mm (cian) · SANGRADO 3 mm — NO IMPRIMIR ESTA CAPA", 1, th + 2.2, 1.6, "#FF00FF"))
    open(os.path.join(OUT, name + "-guia.svg"), "w", encoding="utf-8").write(head + art + g + "</svg>\n")

LEGAL_ING = "INGREDIENTES: Jugo de limón."
KEEP = ["CONSÉRVESE CONGELADO A -18 °C O MENOS.", "Descongelado: refrigere de 1 a 4 °C y consuma",
        "antes de __ días. No se vuelva a congelar."]
MAKER = ["Elaborado por: Puro Limón, S.A. de C.V.", "Domicilio fiscal: ______________________",
         "______________________, México. RFC: ____________", "Hecho en México."]

def nutri(x, y, w, fg, bg, size=1.9):
    """Tabla nutrimental vacía: los valores los entrega el laboratorio."""
    rows = ["Contenido energético", "Proteínas", "Grasas totales", "  Grasas saturadas", "  Grasas trans",
            "Hidratos de carbono disp.", "  Azúcares", "  Azúcares añadidos", "Fibra dietética", "Sodio"]
    rows = rows + ["Cont. energético por envase"]
    lh = size*1.55; h = lh*(len(rows)+2.4)
    o = [f'<rect x="{x}" y="{y}" width="{w}" height="{h:.2f}" fill="{bg}" stroke="{fg}" stroke-width="0.3"/>',
         text(H8, "INFORMACIÓN NUTRIMENTAL", x+1.2, y+size*1.4, size*1.05, fg),
         text(T4, "por 100 ml", x+w-1.2, y+size*1.4, size*0.85, fg, anchor="end"),
         f'<rect x="{x}" y="{y+size*2.1:.2f}" width="{w}" height="0.6" fill="{fg}"/>']
    for i, r in enumerate(rows):
        yy = y + size*2.1 + lh*(i+1)
        o.append(text(T6 if not r.startswith(" ") else T4, r.strip() if not r.startswith(" ") else "   " + r.strip(), x+1.2, yy, size*0.85, fg))
        o.append(text(T4, "__ kcal (__ kJ)" if "energ" in r else ("__ mg" if r.strip() in ("Sodio", "Grasas trans") else "__ g"), x+w-1.2, yy, size*0.85, fg, anchor="end"))
        o.append(f'<rect x="{x+1}" y="{yy+lh*0.3:.2f}" width="{w-2}" height="0.12" fill="{fg}" opacity=".5"/>')
    return "".join(o), h

def gs1_box(x, y, w, h, fg):
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#FFFFFF"/>'
            + '<g class="solo-guia">' + f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="none" stroke="{fg}" stroke-width="0.25" stroke-dasharray="1 0.8"/>'
            + text(T6, "CÓDIGO GS1 / EAN-13", x+w/2, y+h/2-0.4, 1.7, D, anchor="middle")
            + text(T4, "(colocar el código real aquí)", x+w/2, y+h/2+2, 1.4, D, anchor="middle") + '</g>')

def lot_box(x, y, fg, labels=("LOTE:", "CADUCIDAD:"), off=16, bw=24):
    o = []
    for i, l in enumerate(labels):
        o.append(text(H8, l, x, y+i*4.2, 2.1, fg))
        o.append(f'<rect x="{x+off}" y="{y-2.6+i*4.2:.2f}" width="{bw}" height="3.4" fill="none" stroke="{fg}" stroke-width="0.25"/>')
    return "".join(o)

def octagon_zone(x, y, w, h, fg):
    """Reserva para sellos NOM-051: esquina superior derecha de la superficie principal.
    Contorno punteado de octágono: NO imprimir el contorno; aquí va el sello oficial si el análisis lo exige."""
    cx, cy, r = x + w/2, y + h/2, min(w, h)/2 * 0.92
    pts = " ".join(f"{cx + r*math.cos(math.radians(22.5 + 45*i)):.2f},{cy + r*math.sin(math.radians(22.5 + 45*i)):.2f}" for i in range(8))
    return ('<g class="solo-guia">' + f'<polygon points="{pts}" fill="none" stroke="{fg}" stroke-width="0.25" stroke-dasharray="0.8 0.6"/>'
            + text(T6, "SELLO NOM-051", cx, cy-0.6, r*0.2, fg, anchor="middle")
            + text(T4, "(si aplica)", cx, cy+r*0.28, r*0.18, fg, anchor="middle") + '</g>')

# =====================================================================================
# OPCIÓN 1 · «CORTE» — Etiqueta envolvente para botella PET de 1 L  (230 × 95 mm)
# =====================================================================================
def opcion1():
    TW, TH = 230, 95; o = []
    o.append(f'<defs>{snow_pattern("sn1", "#1f4a38", 9)}</defs>')
    o.append(f'<rect x="-3" y="-3" width="{TW+6}" height="{TH+6}" fill="{D}"/>')
    o.append(f'<rect x="-3" y="-3" width="{TW+6}" height="{TH+6}" fill="url(#sn1)"/>')
    # panel frontal (centro, 80 mm)
    fx = 75
    o.append(f'<rect x="{fx}" y="-3" width="80" height="{TH+6}" fill="{D}"/>')
    o.append(place("propuesta-a-corte.svg", fx+3, 12, 52, "o1"))
    o.append(octagon_zone(fx+57, 4, 20, 20, C))
    o.append(text(H8, "LA FRESCURA TIENE CARÁCTER", fx+40, 30.5, 2.3, C, anchor="middle", track=0.45))
    o.append(frozen_slice(fx+40, 49, 11.5, G, D))
    o.append(text(H9, "JUGO DE LIMÓN", fx+40, 69, 7.2, G, anchor="middle", maxw=68))
    o.append(text(H9, "CONGELADO", fx+40, 76.5, 7.2, C, anchor="middle", maxw=68))
    o.append(f'<rect x="{fx+14}" y="79.5" width="52" height="5.6" rx="2.8" fill="{G}"/>')
    o.append(text(H8, "100% JUGO DE LIMÓN", fx+40, 83.4, 2.3, D, anchor="middle", track=0.3))
    o.append(text(H8, "CONTENIDO NETO 1 L", fx+40, 90.6, 2.6, C, anchor="middle", track=0.25))
    # panel izquierdo: legal
    lx = 6
    o.append(text(H8, "JUGO DE LIMÓN CONGELADO", lx, 9, 2.6, G, maxw=63))
    o.append(lines(T4, [LEGAL_ING], lx, 13.5, 1.9, 2.6, C))
    t, h = nutri(lx, 17, 63, D, C)
    o.append(t)
    o.append(lines(T6, KEEP[:1], lx, 17+h+4, 1.9, 2.6, G))
    o.append(lines(T4, KEEP[1:], lx, 17+h+6.6, 1.75, 2.4, C))
    o.append(lines(T4, MAKER, lx, 17+h+12.2, 1.6, 2.2, C))
    # panel derecho: uso + códigos
    rx = 161
    o.append(text(H9, "MODO DE USO", rx, 11, 3.6, G))
    o.append(lines(T4, ["1. Descongele en refrigeración.", "2. Agite antes de usar.",
                        "3. Úselo igual que limón recién", "    exprimido, sin diluir.",
                        "1 L equivale a aprox. __ kg de limón."], rx, 17, 2.0, 2.9, C))
    o.append(text(H8, "IDEAL PARA:", rx, 35.5, 2.1, G, track=0.3))
    o.append(lines(T4, ["Aguas frescas · cocteles · marinados", "ceviches · repostería · aderezos"], rx, 39.3, 1.85, 2.6, C))
    o.append(place("palma-emblema.svg", rx+39, 41.5, 21, "o1s"))
    o.append(gs1_box(rx, 66, 34, 18, D))
    o.append(lot_box(rx+36, 72.5, C, ("LOTE", "CAD."), off=8, bw=16))
    o.append(text(T4, "purolimon.mx · WhatsApp +52 ___ ___ ____", rx, 89.5, 1.7, C))
    guides = (f'<path d="M75 0V95M155 0V95" stroke="#00AEEF" stroke-dasharray="0.6 0.8"/>'
              f'<rect x="224" y="0" width="6" height="95" stroke="#FF8800"/>')
    save("opcion-1-corte-botella-1L-230x95", TW, TH, "".join(o), "Opción 1 · Corte · Etiqueta envolvente botella 1 L", guides)

# =====================================================================================
# OPCIÓN 2 · «CARÁCTER» — Bolsa/pouch 1 kg: etiqueta frente + reverso (110 × 150 mm c/u)
# =====================================================================================
def opcion2():
    TW, TH = 110, 150; o = []
    # FRENTE (eléctrico)
    o.append(f'<defs>{snow_pattern("sn2", "#aedc1c", 10)}</defs>')
    o.append(f'<rect x="-3" y="-3" width="{TW+6}" height="{TH+6}" fill="{G}"/>')
    o.append(f'<rect x="-3" y="-3" width="{TW+6}" height="{TH+6}" fill="url(#sn2)"/>')
    o.append(place("propuesta-b-caracter-electrico.svg", 8, 12, 66, "o2", recolor={G: "none"}))
    o.append(octagon_zone(TW-28, 4, 23, 23, D))
    o.append(text(H8, "LA FRESCURA TIENE CARÁCTER", 8, 60, 3.0, D, maxw=66))
    o.append(f'<rect x="-3" y="72" width="{TW+6}" height="{TH-72+3}" fill="{D}"/>')
    o.append(f'<path d="M-3 72 L{TW+3} 64 L{TW+3} 72Z" fill="{D}"/>')   # cuña diagonal
    o.append(frozen_slice(84, 96, 15, G, D))
    o.append(text(H9, "JUGO", 8, 88, 7.0, C, maxw=60))
    o.append(text(H9, "DE LIMÓN", 8, 96.5, 7.0, C, maxw=60))
    o.append(text(H9, "CONGELADO", 8, 105, 7.0, G, maxw=60))
    o.append(lines(T4, ["Sólo limón exprimido.", "Nada más. Ni pretextos."], 8, 116, 2.4, 3.3, C))
    o.append(f'<rect x="8" y="126" width="36" height="9" rx="4.5" fill="none" stroke="{G}" stroke-width="0.5"/>')
    o.append(text(H8, "-18 °C", 26, 132.2, 3.6, G, anchor="middle"))
    o.append(text(H8, "CONT. NET. 1 kg", TW-8, 132.2, 3.4, C, anchor="end"))
    o.append(text(H6, "100% LIMÓN MEXICANO · HECHO EN MÉXICO", TW/2, 143, 2.1, G, anchor="middle", track=0.4))
    # REVERSO (crema) — desplazado 120 mm a la derecha (dos etiquetas en un pliego)
    X = 126; r = [f'<g transform="translate({X} 0)">',
         f'<rect x="-3" y="-3" width="{TW+6}" height="{TH+6}" fill="{C}"/>',
         f'<rect x="-3" y="-3" width="{TW+6}" height="22" fill="{D}"/>',
         place("propuesta-a-corte.svg", 8, 4, 58, "o2b"),
         text(H8, "1 kg", TW-8, 14, 5, G, anchor="end"),
         text(H8, "JUGO DE LIMÓN CONGELADO", 8, 28, 3.0, D, maxw=94),
         lines(T4, [LEGAL_ING], 8, 33, 2.2, 3, D)]
    t, h = nutri(8, 39, 52, D, W, 2.1); r.append(t)
    r.append(text(H9, "MODO DE USO", 64, 42.5, 3.2, D))
    r.append(lines(T4, ["Descongele en", "refrigeración. Agite.", "Úselo como limón", "recién exprimido.", "1 kg ≈ __ kg de fruta."], 64, 47.5, 2.05, 2.9, D))
    r.append(lines(T6, KEEP[:1], 8, 39+h+5, 2.1, 2.9, D))
    r.append(lines(T4, KEEP[1:] + [""] + MAKER, 8, 39+h+8, 1.85, 2.55, D))
    r.append(gs1_box(66, 99, 36, 19, D))
    r.append(lot_box(8, 132, D))
    r.append(place("palma-emblema.svg", 82, 122, 17, "o2c"))
    r.append(text(T4, "purolimon.mx · WhatsApp +52 ___ ___ ____", 8, 144, 1.9, D))
    r.append("</g>")
    o += r
    guides = "".join(f'<rect x="{ox}" y="0" width="{TW}" height="{TH}" stroke="#FF00FF"/>'
              f'<rect x="{ox+3}" y="3" width="{TW-6}" height="{TH-6}" stroke="#00AEEF" stroke-dasharray="1.5 1"/>' for ox in (0, X))
    # lienzo ampliado a 2 etiquetas
    TW2 = X + TW
    save("opcion-2-caracter-pouch-1kg-frente-reverso", TW2, TH, "".join(o), "Opción 2 · Carácter · Pouch 1 kg frente y reverso", guides, frame=False)

# =====================================================================================
# OPCIÓN 3 · «SELLO» — Etiqueta para cubeta/garrafa 4 L y 19 L, HORECA e industria (200 × 120 mm)
# =====================================================================================
def opcion3():
    TW, TH = 200, 120; o = []
    o.append(f'<rect x="-3" y="-3" width="{TW+6}" height="{TH+6}" fill="{C}"/>')
    o.append(f'<rect x="-3" y="-3" width="88" height="{TH+6}" fill="{D}"/>')
    # sello grande con texto en arco (convertido a trazos)
    cx, cy, R = 42, 52, 33
    o.append(f'<circle cx="{cx}" cy="{cy}" r="{R}" fill="{G}"/>')
    o.append(f'<circle cx="{cx}" cy="{cy}" r="{R-2}" fill="none" stroke="{D}" stroke-width="0.5"/>')
    o.append(f'<circle cx="{cx}" cy="{cy}" r="{R-11}" fill="{D}"/>')
    ring = "JUGO DE LIMÓN CONGELADO · PURO LIMÓN · MÉXICO · "
    size = 3.3; circ = 2*math.pi*(R-7.6); w0 = H8.width(ring, size)
    o.append(arc(H8, ring, cx, cy, R-7.6, -180, size, D, track=(circ - w0)/len(ring)))
    o.append(place("palma-emblema.svg", cx-13.5, cy-17, 27, "o3e"))
    o.append(text(H8, "LA FRESCURA TIENE", cx, 95, 3.2, C, anchor="middle", track=0.4))
    o.append(text(H8, "CARÁCTER", cx, 100.5, 3.2, G, anchor="middle", track=0.4))
    o.append(f'<rect x="{cx-22}" y="104" width="44" height="0.4" fill="{G}"/>')
    o.append(text(H6, "100% LIMÓN MEXICANO", cx, 110, 2.4, C, anchor="middle", track=0.45))
    # área de información
    x = 94
    o.append(place("propuesta-a-corte-positivo.svg", x-2, 7, 70, "o3"))
    o.append(octagon_zone(TW-29, 4, 23, 23, D))
    o.append(text(H9, "JUGO DE LIMÓN CONGELADO", x, 32, 4.6, D, maxw=100))
    o.append(text(H6, "LÍNEA PROFESIONAL · HORECA", x, 37.5, 2.3, D, track=0.4))
    o.append(text(H9, "CONT. NET. 4 L", TW-6, 37.8, 3.6, D, anchor="end"))
    o.append(f'<rect x="{x}" y="41" width="{TW-6-x}" height="0.5" fill="{D}"/>')
    # ficha técnica
    specs = [("°BRIX", "____"), ("ACIDEZ (% ác. cítrico)", "____"), ("pH", "____"), ("RENDIMIENTO (kg fruta / L)", "____")]
    for i, (k, v) in enumerate(specs):
        cxs = x + (i % 2)*52; cys = 48 + (i // 2)*8
        o.append(text(T6, k, cxs, cys, 2.0, D))
        o.append(text(H8, v, cxs + 48, cys, 2.4, D, anchor="end"))
    o.append(lines(T4, [LEGAL_ING, "Exprimido de limón mexicano seleccionado."], x, 66, 2.0, 2.8, D))
    o.append(f'<rect x="{x}" y="72" width="{TW-6-x}" height="11" fill="{D}"/>')
    o.append(text(H9, "MANTENER CONGELADO  -18 °C", x+3, 79.4, 4.0, G, maxw=TW-12-x))
    o.append(lines(T4, KEEP[1:], x, 88, 1.9, 2.6, D))
    o.append(lines(T4, MAKER, x, 95, 1.75, 2.4, D))
    o.append(gs1_box(TW-40, 86, 34, 16, D))
    o.append(lot_box(x, 109, D, ("LOTE:", "CADUCIDAD:"), off=16, bw=24))
    o.append(lot_box(x+46, 109, D, ("ELABORACIÓN:", "CLIENTE:"), off=21, bw=24))
    save("opcion-3-sello-cubeta-4L-19L-200x120", TW, TH, "".join(o), "Opción 3 · Sello · Etiqueta cubeta 4 L / 19 L", "")

if __name__ == "__main__":
    for fn in (opcion1, opcion2, opcion3): fn()
    print("ok")
