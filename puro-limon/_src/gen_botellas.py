"""PURO LIMÓN · Propuesta A «Corte» — etiquetas envolventes para botella de 1 L y 500 mL.
Tabla nutrimental llena (NOM-051-SCFI/SSA1-2010, modificación 2020) con valores de referencia
del jugo de limón crudo (USDA FoodData Central, «Lime juice, raw»), convertidos a 100 mL
con densidad 1.03 g/mL. Deben confirmarse con un análisis de laboratorio antes de imprimir.
Unidades en mm, sangrado 3 mm, todo el texto en curvas."""
import os
import gen_print as gp
from gen_print import (text, lines, place, save, gs1_box, lot_box, Face,
                       H9, H8, H6, T4, T6, G, D, C, W)

gp.OUT = os.path.join(gp.B, "imprenta", "botellas")
os.makedirs(gp.OUT, exist_ok=True)
SEAL = Face("Archivo.ttf", wght=800, wdth=100)
SEALC = Face("Archivo.ttf", wght=900, wdth=72)

# ---------------------------------------------------------------------------------
# Datos nutrimentales. Base USDA por 100 g: 25 kcal, proteína 0.42 g, grasa 0.07 g,
# carbohidratos 8.42 g, fibra 0.4 g, azúcares 1.69 g, sodio 2 mg.  ×1.03 → por 100 mL.
# ---------------------------------------------------------------------------------
DENS = 1.03
BASE = dict(kcal=25, prot=0.42, gras=0.07, sat=0.008, hc=8.42 - 0.4, az=1.69, fib=0.4, na=2)
P100 = {k: v * DENS for k, v in BASE.items()}           # por 100 mL
PORCION = 30                                             # mL = 2 cucharadas

def kj(kcal): return round(kcal * 4.184)
def g(v): return "0 g" if v < 0.05 else f"{v:.1f} g"
def mg(v): return f"{round(v)} mg"
def energia(kcal): return f"{round(kcal)} kcal ({kj(kcal)} kJ)"

def filas(f):
    p = {k: v * f for k, v in P100.items()}
    return [("Contenido energético", energia(p["kcal"]), True),
            ("Proteínas", g(p["prot"]), True),
            ("Grasas totales", g(p["gras"]), True),
            ("Grasas saturadas", g(p["sat"]), False),
            ("Grasas trans", "0 mg", False),
            ("Hidratos de carbono disponibles", g(p["hc"]), True),
            ("Azúcares", g(p["az"]), False),
            ("Azúcares añadidos", "0 g", False),
            ("Fibra dietética", g(p["fib"]), True),
            ("Sodio", mg(p["na"]), True)]

# % de energía de azúcares libres (los azúcares del jugo cuentan como libres en NOM-051)
PCT_AZ = P100["az"] * 4 / P100["kcal"] * 100            # ≈ 27 % ≥ 10 % → EXCESO AZÚCARES
KCAL_AZ = P100["az"] * 4                                 # ≈ 7 kcal < 8 → sin EXCESO CALORÍAS

def nutri(x, y, w, ml, fg, bg, size, lh):
    """Declaración nutrimental llena: por 100 mL y por porción, más energía por envase."""
    env_kcal = P100["kcal"] * ml / 100
    c1, c2 = x + w - 15.5, x + w - 1.2
    o = []
    rows100, rowsP = filas(1), filas(PORCION / 100)
    n = len(rows100)
    h = lh * (n + 6.3)
    o.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h:.2f}" fill="{bg}" stroke="{fg}" stroke-width="0.3"/>')
    yy = y + lh * 1.05
    o.append(text(H8, "DECLARACIÓN NUTRIMENTAL", x + 1.2, yy, size * 1.12, fg, maxw=w - 2.4))
    yy += lh
    o.append(text(T4, f"Tamaño de la porción: {PORCION} mL (2 cucharadas)", x + 1.2, yy, size * 0.9, fg, maxw=w - 2.4))
    yy += lh * 0.85
    o.append(text(T4, f"Porciones por envase: aprox. {round(ml / PORCION)}", x + 1.2, yy, size * 0.9, fg, maxw=w - 2.4))
    yy += lh * 0.95
    o.append(text(T6, "Contenido energético por envase:", x + 1.2, yy, size * 0.95, fg, maxw=w - 2.4 - H8.width(energia(env_kcal), size * 0.95) - 2))
    o.append(text(H8, energia(env_kcal), c2, yy, size * 0.95, fg, anchor="end"))
    yy += lh * 0.55
    o.append(f'<rect x="{x}" y="{yy:.2f}" width="{w}" height="0.7" fill="{fg}"/>')
    yy += lh * 0.95
    o.append(text(T6, "Por 100 mL", c1, yy, size * 0.85, fg, anchor="end"))
    o.append(text(T6, "Por porción", c2, yy, size * 0.85, fg, anchor="end"))
    yy += lh * 0.4
    o.append(f'<rect x="{x + 1}" y="{yy:.2f}" width="{w - 2}" height="0.25" fill="{fg}"/>')
    for (lab, v100, bold), (_, vp, _) in zip(rows100, rowsP):
        yy += lh
        face = T6 if bold else T4
        o.append(text(face, lab if bold else "   " + lab, x + 1.2, yy, size * 0.88, fg, maxw=c1 - x - 17))
        o.append(text(face, v100, c1, yy, size * 0.88, fg, anchor="end"))
        o.append(text(face, vp, c2, yy, size * 0.88, fg, anchor="end"))
        o.append(f'<rect x="{x + 1}" y="{yy + lh * 0.32:.2f}" width="{w - 2}" height="0.12" fill="{fg}" opacity=".5"/>')
    return "".join(o), h

def sello(x, y, w, h, linea1="EXCESO", linea2="AZÚCARES"):
    """Sello de advertencia NOM-051: octágono negro con filete blanco, leyenda en blanco y
    «SECRETARÍA DE SALUD». Medida ancho × alto según Apéndice A (superficie principal)."""
    def octa(x0, y0, ww, hh):
        cc = ww * 0.293
        return (f"M{x0 + cc:.3f} {y0:.3f}H{x0 + ww - cc:.3f}L{x0 + ww:.3f} {y0 + cc:.3f}V{y0 + hh - cc:.3f}"
                f"L{x0 + ww - cc:.3f} {y0 + hh:.3f}H{x0 + cc:.3f}L{x0:.3f} {y0 + hh - cc:.3f}V{y0 + cc:.3f}Z")
    b1, b2 = w * 0.045, w * 0.075            # filete blanco entre dos márgenes negros
    o = [f'<path d="{octa(x, y, w, h)}" fill="#000000"/>',
         f'<path d="{octa(x + b1, y + b1, w - 2*b1, h - 2*b1)}" fill="#FFFFFF"/>',
         f'<path d="{octa(x + b2, y + b2, w - 2*b2, h - 2*b2)}" fill="#000000"/>']
    tw = w * 0.72
    fs = tw / SEALC.width(linea2, 1)         # mismo cuerpo para ambas líneas
    o.append(text(SEALC, linea1, x + w/2, y + h * 0.415, fs, "#FFFFFF", anchor="middle"))
    o.append(text(SEALC, linea2, x + w/2, y + h * 0.415 + fs * 0.98, fs, "#FFFFFF", anchor="middle"))
    ly = y + h * 0.66
    o.append(f'<rect x="{x + w*0.22:.3f}" y="{ly:.3f}" width="{w*0.56:.3f}" height="{w*0.016:.3f}" fill="#FFFFFF"/>')
    o.append(text(SEAL, "SECRETARÍA DE SALUD", x + w/2, ly + w * 0.105, w * 0.075, "#FFFFFF", anchor="middle", maxw=w * 0.58))
    return "".join(o)

def rodaja(cx, cy, r):
    """Rodaja de limón grande (estilo del logotipo A): cáscara, albedo y 8 gajos."""
    import math
    o = [f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{r * 1.22:.2f}" fill="{G}" opacity=".07"/>',
         f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{r * 1.10:.2f}" fill="{G}" opacity=".08"/>',
         f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{r:.2f}" fill="{G}"/>',
         f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{r * 0.86:.2f}" fill="none" stroke="{D}" stroke-width="{r * 0.055:.2f}"/>',
         f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{r * 0.80:.2f}" fill="none" stroke="{C}" stroke-width="{r * 0.03:.2f}" opacity=".7"/>']
    g = [f'<g stroke="{D}" stroke-width="{r * 0.05:.2f}" stroke-linecap="round">']
    for i in range(8):
        a = math.radians(-90 + 22.5 + i * 45)
        g.append(f'<path d="M{cx + math.cos(a)*r*0.12:.2f} {cy + math.sin(a)*r*0.12:.2f}L{cx + math.cos(a)*r*0.74:.2f} {cy + math.sin(a)*r*0.74:.2f}"/>')
    g.append('</g>')
    o += g
    o.append(f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{r * 0.1:.2f}" fill="{D}"/>')
    return "".join(o)

KEEP = ["Consérvese congelado a -18 °C o menos.", "Descongelado, refrigere de 1 a 4 °C y consuma",
        "antes de 5 días. No se vuelva a congelar. Agite antes de usar."]
MAKER = ["Elaborado por: ____________________________", "Domicilio: ________________________________",
         "__________________, Yuc., México. RFC: ____________"]

def stack(blocks, y0, y1):
    """Reparte bloques (alto, función(y)) entre y0 y y1 con el mismo aire entre cada uno."""
    total = sum(h for h, _ in blocks)
    gap = (y1 - y0 - total) / max(len(blocks) - 1, 1)
    out, y = [], y0
    for h, fn in blocks:
        out.append(fn(y)); y += h + gap
    return "".join(out)

def seccion(x, w, titulo, cuerpo, k, fg=None):
    """Encabezado eléctrico + filete + texto crema, alineados a la misma columna."""
    hs, bs, lead = 2.2 * k, 1.85 * k, 2.55 * k
    h = hs + 1.6 * k + lead * len(cuerpo)
    def fn(y):
        return (text(H8, titulo, x, y + hs * 0.78, hs, G, track=0.35 * k, maxw=w)
                + f'<rect x="{x}" y="{y + hs + 0.35*k:.2f}" width="{w}" height="0.18" fill="{G}" opacity=".45"/>'
                + lines(T4, cuerpo, x, y + hs + 1.6 * k + bs * 0.95, bs, lead, fg or C, maxw=w))
    return h, fn

def etiqueta(nombre, titulo, TW, TH, panels, ml, vol, seal_wh, k):
    """panels = (fx, fw): inicio y ancho del frente. k = escala vertical (1 = 95 mm)."""
    fx, fw = panels
    M = 5.2                                   # margen interior de cada panel
    lx, lw = M, fx - 2 * M
    rx = fx + fw + M; rw = TW - 6 - rx - M    # 6 mm de traslape a la derecha
    top, bot = 5.0, TH - 5.0
    o = [f'<rect x="-3" y="-3" width="{TW + 6}" height="{TH + 6}" fill="{D}"/>']

    # ======================= FRENTE =======================
    cx = fx + fw / 2
    o.append(f'<rect x="{fx}" y="-3" width="{fw}" height="{TH + 6}" fill="#0B2018"/>')
    o.append(f'<clipPath id="cf{nombre}"><rect x="{fx}" y="-3" width="{fw}" height="{TH + 6}"/></clipPath>')
    # sello obligatorio, arriba a la derecha, montado en una pestaña crema que cuelga del borde
    sw, sh = seal_wh
    pad = 1.6 * k
    tabw = sw + 2 * pad
    tx = fx + fw - M - tabw + 2.0
    tab_b = top - 1.5 + sh + pad
    o.append(f'<path d="M{tx:.2f} -3V{tab_b - 2.2:.2f}Q{tx:.2f} {tab_b:.2f} {tx + 2.2:.2f} {tab_b:.2f}H{tx + tabw - 2.2:.2f}'
             f'Q{tx + tabw:.2f} {tab_b:.2f} {tx + tabw:.2f} {tab_b - 2.2:.2f}V-3Z" fill="{C}"/>')
    o.append(sello(tx + pad, top - 1.5, sw, sh))
    # lema a la izquierda, centrado con el sello
    ts = 2.5 * k; tl = ts * 1.36
    ty = top - 1.5 + sh / 2 - tl + ts * 0.36
    tw = tx - fx - M - 2.5
    for i, (t, col) in enumerate((("LA FRESCURA", C), ("TIENE", C), ("CARÁCTER", G))):
        o.append(text(H8, t, fx + M, ty + i * tl, ts, col, track=0.5 * k, maxw=tw))
    # banda inferior y rodaja que «amanece» sobre ella
    bh = 12.5 * k
    hy = TH - bh
    rr = fw * 0.25
    o.append(f'<g clip-path="url(#cf{nombre})">{rodaja(cx, hy, rr)}</g>')
    o.append(f'<rect x="{fx}" y="{hy:.2f}" width="{fw}" height="{bh + 3:.2f}" fill="{G}"/>')
    o.append(f'<rect x="{fx}" y="{hy:.2f}" width="{fw}" height="{0.8 * k:.2f}" fill="#0B2018"/>')
    o.append(text(H9, f"CONT. NET. {vol}", cx, TH - bh / 2 + 2.45, 4.8, D, anchor="middle", maxw=fw - 2 * M))
    # cuerpo: logotipo + denominación (una sola vez) + atributos
    lw_logo = fw - 2 * M
    lh_logo = lw_logo * 250 / 910
    den = 3.35 * k
    def denominacion(y):
        t = "JUGO DE LIMÓN CONGELADO"
        wt = H8.width(t, den, 0.42 * k)
        r = (fw - 2 * M - wt) / 2 - 2.2
        o2 = text(H8, t, cx, y + den * 0.75, den, C, anchor="middle", track=0.42 * k, maxw=fw - 2 * M)
        if r > 2:
            o2 += (f'<rect x="{fx + M:.2f}" y="{y + den*0.38:.2f}" width="{r:.2f}" height="0.3" fill="{G}"/>'
                   f'<rect x="{fx + fw - M - r:.2f}" y="{y + den*0.38:.2f}" width="{r:.2f}" height="0.3" fill="{G}"/>')
        return o2
    blocks = [
        (lh_logo * 0.6, lambda y: place("propuesta-a-corte.svg", fx + M, y - lh_logo * 0.07, lw_logo, nombre + "L")),
        (den, denominacion),
        (1.8 * k, lambda y: text(H6, "100% LIMÓN · SIN CONSERVADORES · SIN ADITIVOS", cx, y + 1.5 * k, 1.75 * k, G, anchor="middle", track=0.22 * k, maxw=fw - 2 * M)),
    ]
    o.append(stack(blocks, tab_b + 4.5 * k, hy - rr * 1.22 - 2.5 * k))
    # (sin repeticiones: la denominación sólo aparece una vez en la portada)

    # ======================= PANEL IZQUIERDO =======================
    o.append(text(H8, "INGREDIENTES", lx, top + 2.4 * k, 2.2 * k, G, track=0.35 * k))
    o.append(text(T6, "Jugo de limón.", lx, top + 6.3 * k, 2.5 * k, C))
    o.append(text(T4, "Sólo limón exprimido.", lx + lw, top + 6.3 * k, 1.85 * k, C, anchor="end"))
    ty = top + 9.2 * k
    avail = bot - ty
    lh = avail / (10 + 6.3)
    size = min(lh * 0.66, 2.05 * max(k, 0.92))
    t, h = nutri(lx, ty, lw, ml, D, C, size, lh)
    o.append(t)

    # ======================= PANEL DERECHO =======================
    ph = 6.4 * k
    o.append(f'<rect x="{rx}" y="{top - 1.0:.2f}" width="{rw}" height="{ph:.2f}" rx="{ph/2:.2f}" fill="{G}"/>')
    o.append(text(H9, "MANTÉNGASE CONGELADO · -18 °C", rx + rw / 2, top - 1.0 + ph / 2 + 1.0 * k, 2.5 * k, D, anchor="middle", maxw=rw - 5))
    gw, gh = 30 * k, 15 * k
    secs = [
        seccion(rx, rw, "CONSERVACIÓN", ["Consérvese congelado a -18 °C o menos.",
                                          "Descongelado, refrigere de 1 a 4 °C y consúmase",
                                          "antes de 5 días. No se vuelva a congelar."], k),
        seccion(rx, rw, "MODO DE USO", ["Agite antes de usar. Úselo igual que limón",
                                         "recién exprimido: aguas, cocteles, ceviches,",
                                         "marinados y postres."], k),
        seccion(rx, rw, "ELABORADO POR", ["Razón social: ____________________________",
                                           "Domicilio: _______________________________",
                                           "______________, Yuc., México · RFC: __________"], k),
        (gh, lambda y: gs1_box(rx, y, gw, gh, D)
                       + lot_box(rx + gw + 3, y + gh * 0.36, C, ("LOTE", "CAD."), off=8, bw=rw - gw - 3 - 8)),
    ]
    o.append(stack(secs, top - 1.0 + ph + 4.2 * k, bot - 4.6 * k))
    o.append(text(H6, "HECHO EN MÉXICO", rx, bot, 1.9 * k, G, track=0.35 * k))
    o.append(text(T4, "purolimon.mx · WhatsApp +52 ___ ___ ____", rx + rw, bot, 1.75 * k, C, anchor="end", maxw=rw * 0.6))

    guides = (f'<path d="M{fx} 0V{TH}M{fx + fw} 0V{TH}" stroke="#00AEEF" stroke-dasharray="0.6 0.8"/>'
              f'<rect x="{TW - 6}" y="0" width="6" height="{TH}" stroke="#FF8800"/>')
    save(nombre, TW, TH, "".join(o), titulo, guides)
    return PCT_AZ

if __name__ == "__main__":
    # 1 L: botella PET redonda ~ Ø 73 mm → perímetro ≈ 224 mm + 6 mm de traslape.
    etiqueta("etiqueta-1L-230x95", "Puro Limón · Etiqueta botella 1 L", 230, 95,
             (75, 80), 1000, "1 L", (20, 22.2), 1.0)
    # 500 mL: botella PET redonda ~ Ø 65 mm → perímetro ≈ 204 mm + 6 mm de traslape.
    etiqueta("etiqueta-500mL-210x80", "Puro Limón · Etiqueta botella 500 mL", 210, 80,
             (69, 70), 500, "500 mL", (15, 16.6), 0.84)
    print(f"azúcares: {PCT_AZ:.1f}% de la energía ({KCAL_AZ:.1f} kcal/100 mL)")
    for f in (1, PORCION / 100): print(filas(f))
