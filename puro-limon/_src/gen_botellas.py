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
    h = lh * (n + 5.6) + 1.2
    o.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h:.2f}" fill="{bg}" stroke="{fg}" stroke-width="0.3"/>')
    yy = y + lh * 1.05
    o.append(text(H8, "DECLARACIÓN NUTRIMENTAL", x + 1.2, yy, size * 1.12, fg, maxw=w - 2.4))
    yy += lh
    o.append(text(T4, f"Tamaño de la porción: {PORCION} mL (2 cucharadas)", x + 1.2, yy, size * 0.9, fg, maxw=w - 2.4))
    yy += lh * 0.85
    o.append(text(T4, f"Porciones por envase: aprox. {round(ml / PORCION)}", x + 1.2, yy, size * 0.9, fg, maxw=w - 2.4))
    yy += lh * 0.95
    o.append(text(T6, "Contenido energético por envase:", x + 1.2, yy, size * 0.95, fg))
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
    """Sello de advertencia NOM-051 (octágono negro, borde blanco). Ancho × alto según Apéndice A.
    Reemplazar por el archivo oficial antes de imprimir si la imprenta lo exige."""
    c = w * 0.29
    def octa(x0, y0, ww, hh, cc):
        return (f"M{x0 + cc:.2f} {y0:.2f}H{x0 + ww - cc:.2f}L{x0 + ww:.2f} {y0 + cc:.2f}V{y0 + hh - cc:.2f}"
                f"L{x0 + ww - cc:.2f} {y0 + hh:.2f}H{x0 + cc:.2f}L{x0:.2f} {y0 + hh - cc:.2f}V{y0 + cc:.2f}Z")
    b = w * 0.035
    o = [f'<path d="{octa(x, y, w, h, c)}" fill="#000000"/>',
         f'<path d="{octa(x + b, y + b, w - 2*b, h - 2*b, c - b*0.6)}" fill="none" stroke="#FFFFFF" stroke-width="{w * 0.025:.3f}"/>']
    fs = w * 0.205
    o.append(text(SEAL, linea1, x + w/2, y + h * 0.42, fs, "#FFFFFF", anchor="middle", maxw=w * 0.78))
    o.append(text(SEAL, linea2, x + w/2, y + h * 0.42 + fs * 1.02, fs, "#FFFFFF", anchor="middle", maxw=w * 0.78))
    o.append(f'<rect x="{x + w*0.2:.2f}" y="{y + h*0.71:.2f}" width="{w*0.6:.2f}" height="{w*0.012:.3f}" fill="#FFFFFF"/>')
    o.append(text(SEAL, "SECRETARÍA DE SALUD", x + w/2, y + h * 0.80, w * 0.072, "#FFFFFF", anchor="middle", maxw=w * 0.66))
    return "".join(o)

KEEP = ["Consérvese congelado a -18 °C o menos.", "Descongelado, refrigere de 1 a 4 °C y consuma",
        "antes de 5 días. No se vuelva a congelar. Agite antes de usar."]
MAKER = ["Elaborado por: ____________________________", "Domicilio: ________________________________",
         "__________________, Yuc., México. RFC: ____________"]

def etiqueta(nombre, titulo, TW, TH, panels, ml, vol, seal_wh, k):
    """panels = (fx, fw, rx): inicio y ancho del frente, inicio del panel derecho. k = escala vertical."""
    fx, fw, rx = panels
    lx, lw = 5, fx - 10
    rw = TW - 6 - rx - 4
    o = [f'<rect x="-3" y="-3" width="{TW + 6}" height="{TH + 6}" fill="{D}"/>']
    # trama sutil de rodajas en los paneles laterales
    o.append(f'<rect x="{fx}" y="-3" width="{fw}" height="{TH + 6}" fill="#0C2219"/>')

    # ---------------- FRENTE (superficie principal de exhibición) ----------------
    sw, sh = seal_wh
    o.append(sello(fx + fw - sw - 3, 3.5, sw, sh))
    logo_w = fw - sw - 8.5
    o.append(place("propuesta-a-corte.svg", fx + 3, 3.5 + sh/2 - logo_w*250/910/2, logo_w, nombre + "L"))
    y = 3.5 + sh + 4.8 * k
    o.append(text(H8, "LA FRESCURA TIENE CARÁCTER", fx + fw/2, y, 2.25 * k, C, anchor="middle", track=0.45 * k, maxw=fw - 8))
    iso = 25 * k
    o.append(place("isotipo.svg", fx + fw/2 - iso/2, y + 1.8 * k, iso, nombre + "I",
                   recolor={'<rect width="200" height="200" rx="44" fill="#102B20"/>': ""}))
    y += iso + 7.2 * k
    o.append(text(H9, "JUGO DE LIMÓN", fx + fw/2, y, 7.0 * k, G, anchor="middle", maxw=fw - 8))
    y += 6.6 * k
    o.append(text(H9, "CONGELADO", fx + fw/2, y, 5.2 * k, C, anchor="middle", maxw=fw - 8))
    y += 3.0 * k
    pw = fw - 22
    o.append(f'<rect x="{fx + 11}" y="{y:.2f}" width="{pw}" height="{5.4 * k:.2f}" rx="{2.7 * k:.2f}" fill="{G}"/>')
    o.append(text(H8, "100% JUGO DE LIMÓN", fx + fw/2, y + 3.75 * k, 2.3 * k, D, anchor="middle", track=0.3 * k, maxw=pw - 4))
    y += 9.6 * k
    o.append(text(H6, "SIN CONSERVADORES · SIN ADITIVOS", fx + fw/2, y, 2.0 * k, C, anchor="middle", track=0.25 * k, maxw=fw - 8))
    # contenido neto: dígitos ≥ 3.2 mm (NOM-030, superficie de 32 a 161 cm²)
    o.append(text(H9, f"CONT. NET. {vol}", fx + fw/2, TH - 4.2, 4.8, G, anchor="middle", maxw=fw - 8))

    # ---------------- PANEL IZQUIERDO: denominación, ingredientes, tabla ----------------
    y = 8.2 * k
    o.append(text(H9, "JUGO DE LIMÓN CONGELADO", lx, y, 3.0 * k, G, maxw=lw))
    y += 4.4 * k
    o.append(text(T6, "INGREDIENTES: Jugo de limón.", lx, y, 2.15 * k, C, maxw=lw))
    y += 3.2 * k
    o.append(text(T4, "Sin conservadores ni aditivos. Sólo limón exprimido.", lx, y, 1.85 * k, C, maxw=lw))
    y += 2.4 * k
    size, lh = 2.2 * max(k, 0.9), 3.05 * k
    t, h = nutri(lx, y, lw, ml, D, C, size, lh)
    o.append(t)
    o.append(text(H6, "HECHO EN MÉXICO · 100% LIMÓN MEXICANO", lx, min(y + h + 4.2 * k, TH - 3.6), 2.0 * k, G, track=0.2, maxw=lw))

    # ---------------- PANEL DERECHO: conservación, uso, fabricante, códigos ----------------
    y = 8.2 * k
    o.append(f'<rect x="{rx}" y="{y - 4.4*k:.2f}" width="{rw}" height="{6.2*k:.2f}" rx="1" fill="{G}"/>')
    o.append(text(H9, "MANTÉNGASE CONGELADO  -18 °C", rx + rw/2, y, 2.7 * k, D, anchor="middle", maxw=rw - 4))
    y += 5.4 * k
    o.append(lines(T4, KEEP, rx, y, 1.8 * k, 2.5 * k, C, maxw=rw))
    y += 2.5 * k * len(KEEP) + 3.0 * k
    o.append(text(H8, "MODO DE USO", rx, y, 2.4 * k, G, track=0.3))
    y += 3.4 * k
    o.append(lines(T4, ["Úselo igual que limón recién exprimido:",
                        "aguas, cocteles, ceviches, marinados y postres."], rx, y, 1.8 * k, 2.5 * k, C, maxw=rw))
    y += 2.5 * k * 2 + 2.6 * k
    o.append(lines(T4, MAKER, rx, y, 1.65 * k, 2.3 * k, C, maxw=rw))
    y += 2.3 * k * len(MAKER) + 1.5 * k
    gw, gh = 31 * k, 16 * k
    gy = TH - 7 - gh
    # emblema de la palma centrado en el hueco entre el fabricante y los códigos
    eh = gy - 2.5 * k - y
    ew = eh * 240 / 300
    o.append(place("palma-emblema.svg", rx + rw/2 - ew/2, y, ew, nombre + "P"))
    o.append(gs1_box(rx, gy, gw, gh, D))
    o.append(lot_box(rx + gw + 2.5, gy + 5 * k, C, ("LOTE", "CAD."), off=8, bw=rw - gw - 2.5 - 8.5))
    o.append(text(T4, "purolimon.mx · WhatsApp +52 ___ ___ ____", rx, TH - 3.6, 1.75 * k, C, maxw=rw))
    guides = (f'<path d="M{fx} 0V{TH}M{fx + fw} 0V{TH}" stroke="#00AEEF" stroke-dasharray="0.6 0.8"/>'
              f'<rect x="{TW - 6}" y="0" width="6" height="{TH}" stroke="#FF8800"/>')
    save(nombre, TW, TH, "".join(o), titulo, guides)
    return PCT_AZ

if __name__ == "__main__":
    # 1 L: botella PET redonda ~ Ø 73 mm → perímetro ≈ 224 mm + 6 mm de traslape.
    etiqueta("etiqueta-1L-230x95", "Puro Limón · Etiqueta botella 1 L", 230, 95,
             (75, 80, 161), 1000, "1 L", (20, 22.2), 1.0)
    # 500 mL: botella PET redonda ~ Ø 65 mm → perímetro ≈ 204 mm + 6 mm de traslape.
    etiqueta("etiqueta-500mL-210x80", "Puro Limón · Etiqueta botella 500 mL", 210, 80,
             (69, 70, 145), 500, "500 mL", (15, 16.6), 0.84)
    print(f"azúcares: {PCT_AZ:.1f}% de la energía ({KCAL_AZ:.1f} kcal/100 mL)")
    for f in (1, PORCION / 100): print(filas(f))
