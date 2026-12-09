"""Aplicaciones de marca en SVG: caja de exportación, etiqueta PLU, malla/bolsa, uniformes, vehículo."""
import os, re
B = os.path.join(os.path.dirname(__file__), "..")
G, D, C = "#C5F52A", "#102B20", "#FFF5DF"
FONT = "font-family=\"'Archivo','Helvetica Neue',Arial,sans-serif\""

def inner(name):
    s = open(os.path.join(B, "logos", name), encoding="utf-8").read()
    vb = re.search(r'viewBox="([^"]+)"', s).group(1).split()
    body = s.split("</title>", 1)[1].rsplit("</svg>", 1)[0]
    return body, [float(v) for v in vb]

def place(name, x, y, w, strip_bg=False, uid=""):
    body, (vx, vy, vw, vh) = inner(name)
    if strip_bg: body = re.sub(r'^<rect [^>]*/>', '', body, count=1)
    if uid: body = body.replace('id="stencil"', f'id="st{uid}"').replace('url(#stencil)', f'url(#st{uid})').replace('id="arc"', f'id="arc{uid}"').replace('href="#arc"', f'href="#arc{uid}"').replace('id="m"', f'id="m{uid}"').replace('url(#m)', f'url(#m{uid})')
    k = w / vw
    return f'<g transform="translate({x} {y}) scale({k:.4f}) translate({-vx} {-vy})">{body}</g>', vh * k

def save(name, w, h, body, title):
    with open(os.path.join(B, "aplicaciones", name), "w", encoding="utf-8") as fh:
        fh.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" role="img" aria-label="{title}"><title>{title}</title>{body}</svg>\n')

def pattern(pid, fg, bg, size=60):
    # patrón de marca: rodajas geométricas en retícula diagonal
    return (f'<pattern id="{pid}" width="{size}" height="{size}" patternUnits="userSpaceOnUse" patternTransform="rotate(-20)">'
            f'<rect width="{size}" height="{size}" fill="{bg}"/>'
            f'<circle cx="{size/2}" cy="{size/2}" r="{size*0.22}" fill="none" stroke="{fg}" stroke-width="{size*0.06}"/>'
            f'<path d="M{size/2} {size*0.28}V{size*0.72}M{size*0.31} {size*0.39}L{size*0.69} {size*0.61}M{size*0.31} {size*0.61}L{size*0.69} {size*0.39}" stroke="{fg}" stroke-width="{size*0.05}"/>'
            f'</pattern>')

# ---------------- 1. Caja de exportación 40 lb (isométrica simplificada) ----------------
def caja():
    W, H = 1200, 820
    logo, _ = place("propuesta-a-corte.svg", 165, 360, 560, strip_bg=True, uid="cx")
    seal, _ = place("propuesta-c-sello.svg", 830, 180, 150, uid="cs")
    s = (f'<defs>{pattern("pt", "#1d4a37", D, 56)}{pattern("pg", "#a9d81c", G, 56)}</defs>'
         f'<rect width="{W}" height="{H}" fill="{C}"/>'
         f'<ellipse cx="560" cy="735" rx="470" ry="38" fill="#102B20" opacity=".12"/>'
         # cara frontal
         f'<path d="M120 300 L840 300 L840 720 L120 720 Z" fill="{D}"/>'
         f'<path d="M120 300 L840 300 L840 340 L120 340 Z" fill="url(#pt)"/>'
         # cara lateral
         f'<path d="M840 300 L1050 210 L1050 600 L840 720 Z" fill="{G}"/>'
         f'<path d="M840 300 L1050 210 L1050 600 L840 720 Z" fill="url(#pg)" opacity=".55"/>'
         # tapa
         f'<path d="M120 300 L330 210 L1050 210 L840 300 Z" fill="#1a3d2e"/>'
         f'<path d="M420 250 h220 v24 h-220z" fill="{D}" opacity=".6"/>'  # asa
         + logo + seal +
         f'<text x="165" y="560" {FONT} font-size="20" font-weight="700" letter-spacing="5" fill="{G}">PERSIAN LIME · LIMÓN PERSA</text>'
         f'<text x="165" y="600" {FONT} font-size="16" letter-spacing="3" fill="{C}" opacity=".8">40 LB · 18.14 KG · SIZE 200 · PRODUCT OF MEXICO</text>'
         f'<rect x="165" y="630" width="190" height="56" fill="{C}"/>'
         + "".join(f'<rect x="{175+i*6}" y="638" width="{3 if i%3 else 2}" height="40" fill="{D}"/>' for i in range(29)) +
         f'<text x="385" y="664" {FONT} font-size="14" fill="{C}" opacity=".7">LOT PL-2612-VER · PACKED: MARTÍNEZ DE LA TORRE, VER.</text>'
         f'<g transform="translate(880 470) skewY(-23)"><text {FONT} font-size="34" font-weight="800" fill="{D}">200</text>'
         f'<text y="34" {FONT} font-size="14" font-weight="700" letter-spacing="3" fill="{D}">COUNT / CALIBRE</text></g>')
    save("caja-exportacion-40lb.svg", W, H, s, "Caja de exportación 40 lb Puro Limón")

# ---------------- 2. Etiquetas: PLU 4048 + etiqueta de caja ----------------
def etiquetas():
    W, H = 1200, 640
    iso, _ = place("isotipo.svg", 150, 160, 220, uid="ei")
    logo, _ = place("propuesta-a-corte-positivo.svg", 560, 130, 520, strip_bg=True, uid="el")
    s = (f'<rect width="{W}" height="{H}" fill="#f2ead3"/>'
         # PLU oval
         f'<ellipse cx="260" cy="300" rx="190" ry="160" fill="{D}"/>'
         f'<circle cx="245" cy="230" r="70" fill="{G}"/>'
         f'<g stroke="{D}" stroke-width="8" stroke-linecap="round"><path d="M245 230V178M245 230l45 26M245 230l45-26M245 230v52M245 230l-45 26M245 230l-45-26"/></g>'
         f'<circle cx="245" cy="230" r="54" fill="none" stroke="{D}" stroke-width="8"/>'
         f'<path d="M290 182C290 158 308 142 330 142C330 164 314 182 290 182Z" fill="{C}"/>'
         f'<text x="260" y="350" text-anchor="middle" {FONT} font-size="64" font-weight="800" fill="{C}">4048</text>'
         f'<text x="260" y="385" text-anchor="middle" {FONT} font-size="18" font-weight="700" letter-spacing="4" fill="{G}">PURO LIMÓN</text>'
         f'<text x="260" y="412" text-anchor="middle" {FONT} font-size="14" letter-spacing="3" fill="{C}">MEXICO</text>'
         f'<text x="260" y="510" text-anchor="middle" {FONT} font-size="16" fill="{D}">Etiqueta PLU · fruta individual (Ø 28 mm)</text>'
         # etiqueta de caja
         f'<rect x="540" y="90" width="580" height="420" rx="8" fill="{C}" stroke="{D}" stroke-width="3"/>'
         + logo +
         f'<rect x="540" y="300" width="580" height="210" fill="{D}"/>'
         f'<text x="570" y="345" {FONT} font-size="18" font-weight="700" letter-spacing="3" fill="{G}">PERSIAN LIME · CAT. I · CALIBRE 175</text>'
         f'<text x="570" y="380" {FONT} font-size="15" fill="{C}">Net wt 40 lb (18.14 kg) · Packed 09-DEC-26 · Lot PL-2612-VER</text>'
         f'<text x="570" y="408" {FONT} font-size="15" fill="{C}">Grower ID GGN 4063061XXXXXX · Packer: Puro Limón S.A. de C.V.</text>'
         f'<text x="570" y="436" {FONT} font-size="15" fill="{C}">Product of Mexico · Producto de México</text>'
         f'<rect x="930" y="430" width="160" height="60" fill="{C}"/>'
         + "".join(f'<rect x="{938+i*5}" y="436" width="{2 if i%2 else 3}" height="48" fill="{D}"/>' for i in range(29)) +
         f'<text x="830" y="575" text-anchor="middle" {FONT} font-size="16" fill="{D}">Etiqueta de caja con trazabilidad PTI (GTIN + lote + fecha)</text>')
    save("etiquetas.svg", W, H, s, "Etiquetas Puro Limón: PLU y etiqueta de caja")

# ---------------- 3. Empaque retail: malla 1 kg y bolsa kraft ----------------
def empaques():
    W, H = 1200, 760
    tag_logo, _ = place("propuesta-b-caracter-electrico.svg", 205, 120, 190, uid="m1")
    bag_logo, _ = place("propuesta-a-corte-positivo.svg", 690, 300, 360, strip_bg=True, uid="b1")
    limes = "".join(f'<circle cx="{x}" cy="{y}" r="44" fill="{c}"/><circle cx="{x-12}" cy="{y-14}" r="10" fill="#fff" opacity=".35"/>'
                    for x, y, c in [(230,420,"#8fc21a"),(320,400,"#a5d321"),(260,500,"#7fb317"),(350,490,"#94c81c"),(300,580,"#86ba19"),(220,590,"#9acc1f"),(380,580,"#8cbf1a")])
    s = (f'<defs><pattern id="mesh" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
         f'<path d="M0 0H18M0 0V18" stroke="{D}" stroke-width="3"/></pattern></defs>'
         f'<rect width="{W}" height="{H}" fill="{C}"/>'
         # malla
         f'<path d="M170 330 Q300 300 430 330 L450 640 Q300 680 150 640Z" fill="#cfe7a0"/>' + limes +
         f'<path d="M170 330 Q300 300 430 330 L450 640 Q300 680 150 640Z" fill="url(#mesh)" opacity=".55"/>'
         f'<rect x="190" y="100" width="220" height="245" rx="10" fill="{G}"/>' + tag_logo +
         f'<text x="300" y="320" text-anchor="middle" {FONT} font-size="20" font-weight="800" fill="{D}">1 KG · LIMÓN PERSA</text>'
         f'<text x="300" y="700" text-anchor="middle" {FONT} font-size="16" fill="{D}">Malla retail 1 kg con cabezal impreso</text>'
         # bolsa kraft premium / stand-up
         f'<path d="M640 180 L1100 180 L1080 640 L660 640Z" fill="{D}"/>'
         f'<path d="M640 180 L1100 180 L1100 230 L640 230Z" fill="#0b1f17"/>'
         f'<rect x="760" y="430" width="220" height="140" rx="70" fill="{G}" opacity=".18"/>'
         f'<rect x="780" y="455" width="180" height="90" rx="45" fill="none" stroke="{G}" stroke-width="3" stroke-dasharray="6 8"/>'
         f'<text x="870" y="507" text-anchor="middle" {FONT} font-size="15" font-weight="700" fill="{G}">VENTANA · 12 PZ</text>'
         + bag_logo.replace(D, "#__D__").replace(C, D).replace("#__D__", C) +
         f'<text x="870" y="610" text-anchor="middle" {FONT} font-size="15" letter-spacing="3" fill="{G}">PREMIUM SELECT · SIN SEMILLA</text>'
         f'<text x="870" y="700" text-anchor="middle" {FONT} font-size="16" fill="{D}">Bolsa stand-up premium para retail y gourmet</text>')
    save("empaques-retail.svg", W, H, s, "Empaques retail Puro Limón")

# ---------------- 4. Uniformes: playera, gorra y chaleco de empaque ----------------
def uniformes():
    W, H = 1200, 700
    iso1, _ = place("isotipo-mono-crema.svg", 0, 0, 1, uid="u0")
    chest, _ = place("isotipo.svg", 270, 260, 70, uid="u1")
    back, _ = place("propuesta-a-corte.svg", 760, 300, 300, strip_bg=True, uid="u2")
    cap, _ = place("isotipo-mono-oscuro.svg", 520, 520, 80, uid="u3")
    s = (f'<rect width="{W}" height="{H}" fill="{C}"/>'
         # playera polo frente
         f'<path d="M180 170 L260 140 Q300 175 340 140 L420 170 L470 260 L420 285 L410 250 L410 560 L190 560 L190 250 L180 285 L130 260Z" fill="{D}"/>'
         f'<path d="M260 140 Q300 175 340 140 L330 200 L300 230 L270 200Z" fill="{G}"/>'
         + chest +
         f'<text x="300" y="610" text-anchor="middle" {FONT} font-size="16" fill="{D}">Polo de campo — verde oscuro, cuello eléctrico</text>'
         # chaleco espalda (alta visibilidad de empaque)
         f'<path d="M700 160 L800 150 Q910 175 1020 150 L1120 160 L1110 560 L710 560Z" fill="{G}"/>'
         f'<rect x="710" y="470" width="400" height="22" fill="{C}"/><rect x="710" y="500" width="400" height="8" fill="{D}"/>'
         + back.replace(G, "#__G__").replace(C, D).replace("#__G__", D) +
         f'<text x="910" y="420" text-anchor="middle" {FONT} font-size="18" font-weight="800" letter-spacing="6" fill="{D}">EMPAQUE · QA</text>'
         f'<text x="910" y="610" text-anchor="middle" {FONT} font-size="16" fill="{D}">Chaleco empacadora (espalda) — alta visibilidad</text>'
         # gorra
         f'<path d="M470 560 Q560 470 650 560 Z" fill="{G}"/><path d="M640 555 Q700 560 720 580 L640 580Z" fill="{D}"/>'
         + cap.replace('fill="#102B20"', f'fill="{D}"') +
         f'<text x="570" y="650" text-anchor="middle" {FONT} font-size="16" fill="{D}">Gorra — isotipo bordado</text>')
    save("uniformes.svg", W, H, s, "Uniformes Puro Limón")

# ---------------- 5. Vehículo: tractocamión refrigerado + camioneta de reparto ----------------
def vehiculo():
    W, H = 1400, 620
    side, _ = place("propuesta-a-corte.svg", 360, 150, 640, strip_bg=True, uid="v1")
    iso, _ = place("isotipo.svg", 1170, 175, 120, uid="v2")
    s = (f'<defs>{pattern("vp", "#1d4a37", D, 70)}</defs>'
         f'<rect width="{W}" height="{H}" fill="{C}"/>'
         f'<rect y="500" width="{W}" height="6" fill="{D}" opacity=".15"/>'
         # caja refrigerada
         f'<rect x="80" y="100" width="1020" height="360" rx="10" fill="{D}"/>'
         f'<rect x="80" y="100" width="1020" height="360" rx="10" fill="url(#vp)" opacity=".5"/>'
         f'<path d="M80 380 L1100 300 L1100 460 L80 460Z" fill="{G}"/>'  # cuña diagonal eléctrica
         + side +
         f'<text x="380" y="420" {FONT} font-size="26" font-weight="800" letter-spacing="4" fill="{D}">EXPORT · WHOLESALE · COLD CHAIN</text>'
         f'<text x="380" y="448" {FONT} font-size="18" font-weight="600" letter-spacing="2" fill="{D}">purolimon.mx · WhatsApp +52 000 000 0000</text>'
         f'<rect x="96" y="120" width="84" height="40" rx="4" fill="{G}"/><text x="138" y="146" text-anchor="middle" {FONT} font-size="14" font-weight="800" fill="{D}">9–10 °C</text>'
         # cabina
         f'<path d="M1110 200 L1250 200 Q1310 210 1330 300 L1340 460 L1110 460Z" fill="{G}"/>'
         f'<path d="M1180 220 L1250 220 Q1295 230 1310 300 L1180 300Z" fill="#0b1f17" opacity=".85"/>'
         + iso.replace('rx="44"', 'rx="30"')
         + "".join(f'<circle cx="{x}" cy="470" r="44" fill="#0b1f17"/><circle cx="{x}" cy="470" r="18" fill="{C}"/>' for x in (200, 310, 900, 1010, 1260)) +
         f'<text x="700" y="570" text-anchor="middle" {FONT} font-size="18" fill="{D}">Tractocamión refrigerado — costado conductor. La cuña eléctrica marca dirección y velocidad.</text>')
    save("vehiculo-refrigerado.svg", W, H, s, "Vehículo refrigerado Puro Limón")

    # camioneta de reparto local
    W2, H2 = 1000, 520
    logo, _ = place("propuesta-b-caracter.svg", 360, 170, 220, strip_bg=True, uid="v3")
    s2 = (f'<rect width="{W2}" height="{H2}" fill="{C}"/>'
          f'<path d="M80 130 Q90 100 130 100 L640 100 L640 390 L80 390Z" fill="{D}"/>'
          f'<path d="M640 160 L790 160 Q860 170 890 260 L900 390 L640 390Z" fill="{D}"/>'
          f'<path d="M660 180 L780 180 Q830 190 850 260 L660 260Z" fill="#cfe7a0"/>'
          f'<path d="M80 390 L900 300 L900 390Z" fill="{G}"/>'
          + logo +
          f'<text x="120" y="150" {FONT} font-size="16" font-weight="700" letter-spacing="3" fill="{G}">REPARTO A RESTAURANTES · HORECA</text>'
          + "".join(f'<circle cx="{x}" cy="395" r="40" fill="#0b1f17"/><circle cx="{x}" cy="395" r="16" fill="{C}"/>' for x in (210, 760)) +
          f'<text x="500" y="490" text-anchor="middle" {FONT} font-size="16" fill="{D}">Camioneta de reparto urbano (versión «Carácter»)</text>')
    save("vehiculo-reparto.svg", W2, H2, s2, "Camioneta de reparto Puro Limón")

caja(); etiquetas(); empaques(); uniformes(); vehiculo(); print("ok")
