# Puro Limón · Etiquetas de botella 1 L y 500 mL (Propuesta A «Corte»)

| Archivo | Medida final | Con sangrado |
|---|---|---|
| `etiqueta-1L-230x95.pdf` | 230 × 95 mm | 236 × 101 mm |
| `etiqueta-500mL-210x80.pdf` | 210 × 80 mm | 216 × 86 mm |

- Archivos **sin** `-guia` → mandar a imprenta. Los `-guia` muestran corte (magenta), zona segura (cian),
  dobleces del frente (cian punteado) y traslape de pegado de 6 mm (naranja). No se imprimen.
- Medidas pensadas para botella PET redonda (Ø ≈ 73 mm la de 1 L, Ø ≈ 65 mm la de 500 mL).
  **Mide tu botella**: perímetro + 6 mm = ancho de la etiqueta; ajusta antes de mandar.
- Material: BOPP blanco o transparente con adhesivo para congelación (freezer-grade).

## Vista en botella
`mockup-botellas.png` muestra ambas etiquetas montadas (sólo presentación, no se imprime).

## Tabla nutrimental (por 100 mL)
| | Por 100 mL | Por porción (30 mL) |
|---|---|---|
| Contenido energético | 26 kcal (108 kJ) | 8 kcal (32 kJ) |
| Proteínas | 0.4 g | 0.1 g |
| Grasas totales | 0.1 g | 0 g |
| Grasas saturadas | 0 g | 0 g |
| Grasas trans | 0 mg | 0 mg |
| Hidratos de carbono disponibles | 8.3 g | 2.5 g |
| Azúcares | 1.7 g | 0.5 g |
| Azúcares añadidos | 0 g | 0 g |
| Fibra dietética | 0.4 g | 0.1 g |
| Sodio | 2 mg | 1 mg |

Energía por envase: **1 L = 258 kcal (1077 kJ)** · **500 mL = 129 kcal (539 kJ)**.

Fuente: valores de referencia USDA FoodData Central «Lime juice, raw» (por 100 g) × densidad 1.03 g/mL.
**Antes de la impresión final, confirmar con un análisis bromatológico de laboratorio** de su propio jugo
(el limón varía por variedad, temporada y madurez). Si cambian los valores, se editan en `_src/gen_botellas.py` (`BASE`).

## Sello «EXCESO AZÚCARES»
Aunque no se le agrega nada, la NOM-051 cuenta los azúcares naturales de los **jugos** como «azúcares libres».
El jugo de limón tiene ≈ 7 kcal de azúcares por cada 26 kcal = **27 % de la energía** (el límite es 10 %),
así que le corresponde **1 sello: EXCESO AZÚCARES**. No le toca «EXCESO CALORÍAS» (7 kcal < 8 kcal de azúcares por 100 mL).

- Tamaño del sello según superficie principal (NOM-030: 40 % del perímetro × alto):
  1 L ≈ 85 cm² → **2.0 × 2.22 cm** · 500 mL ≈ 56 cm² → **1.5 × 1.66 cm**.
- El sello va sobre una pestaña crema que cuelga del borde superior: no tapa ni altera el sello, sólo lo separa del fondo oscuro.
- El octágono está dibujado a la medida; si la imprenta o el verificador lo piden, sustitúyanlo por el archivo oficial.
- Con sello no se pueden poner frases nutrimentales como «sin azúcar añadida» o «bajo en calorías».
  Por eso el frente dice **«Sin conservadores · Sin aditivos»** (es sobre ingredientes, no nutrimental).

## Pendiente de llenar
Razón social, domicilio y RFC del fabricante · WhatsApp · código de barras GS1 real · lote y caducidad
(se pueden imprimir en blanco y marcar con fechador). Días de vida descongelado (puse 5; validar con su prueba de anaquel).
