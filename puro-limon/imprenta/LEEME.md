# Archivos para imprenta · PURO LIMÓN · Jugo de limón congelado

Tres opciones listas para mandar a la imprenta o al proveedor de etiquetas. Todas en **vectores**, a **tamaño real en milímetros**, con **3 mm de sangrado** y **todo el texto convertido a trazos** (no hacen falta fuentes).

| Opción | Envase | Medida final (corte) | Archivo con sangrado |
|---|---|---|---|
| **1 · Corte** | Etiqueta envolvente, botella PET 1 L | 230 × 95 mm (incluye 6 mm de traslape para pegado) | `opcion-1-corte-botella-1L-230x95.pdf / .svg` |
| **2 · Carácter** | Pouch / bolsa 1 kg: frente + reverso en un pliego | 110 × 150 mm cada cara | `opcion-2-caracter-pouch-1kg-frente-reverso.pdf / .svg` |
| **3 · Sello** | Cubeta o garrafa 4 L / 19 L (HORECA) | 200 × 120 mm | `opcion-3-sello-cubeta-4L-19L-200x120.pdf / .svg` |

- Los archivos **sin sufijo** son los de impresión.
- Los archivos **«-guia»** muestran la línea de corte (magenta), la zona segura (cian), el traslape (naranja), la reserva del sello NOM-051 y la caja del código de barras. **No se imprimen.**

## Antes de imprimir (checklist)
1. Llenar los espacios `__`: datos fiscales, días de vida descongelado, rendimiento y tabla nutrimental (con el análisis de laboratorio). Ver `../NOM-051.md`.
2. Insertar el **código GS1** real en la caja blanca.
3. Insertar el **sello NOM-051** si aplica (esquina superior derecha del frente).
4. Lote y caducidad: se imprimen en línea (inkjet, termo-transferencia o sello). Por eso los recuadros van vacíos.
5. Pedir a la imprenta una **prueba de color**: el verde eléctrico #C5F52A no sale en CMYK estándar. Pedir **tinta directa** o, si es CMYK, aceptar un verde un poco más apagado.
6. **Material** sugerido para congelación: BOPP blanco o transparente con **adhesivo para congelador** (*freezer grade*, aguanta -20 °C y condensación) y barniz o laminado mate.

## Edición
- Ábrelo en Illustrator, Inkscape (gratis), CorelDRAW o Affinity. Los textos son trazos, así que para cambiar un texto lo más fácil es editar `../_src/gen_print.py` y volver a generar:
  ```bash
  pip install fonttools
  python3 _src/gen_print.py      # genera los SVG
  node _src/pdf.js               # genera los PDF (requiere Playwright)
  ```
- Fuentes usadas (licencia libre SIL OFL): Archivo e Inter, en `_src/fonts`.
