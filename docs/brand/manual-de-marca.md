# Manual de marca — Nuvemeter (familia Nuvora)

> Versión navegable con portada, tokens y componentes: https://claude.ai/artifact/Gu1UN46FLUk2pY3Dt63Qf8

Nuvemeter es la plataforma de participación en vivo para el aula de la familia **Nuvora**. Docentes lanzan encuestas, cuestionarios, nubes de palabras y preguntas anónimas; los estudiantes responden desde el celular con un código de 6 dígitos, sin registrarse. La marca debe sentirse como un salón con buena energía: clara, colorida y confiable, nunca infantil.

**Promesa:** Cada voz del aula, medida en vivo.

## Esencia

- **Propósito.** Que participar en clase sea tan fácil como levantar la mano, y que el docente vea en segundos qué entendió el grupo.
- **Personalidad.** Cercana, entusiasta y rigurosa. Celebra el acierto sin humillar el error. Habla como una buena maestra: directa, cálida, con datos.
- **Idea gráfica.** La nube (la familia Nuvora) contiene tres barras que suben: cada respuesta suma y el grupo crece a la vista.

## Arquitectura de marca

Nuvemeter es una **marca respaldada** por Nuvora. Nuvemeter firma el producto; Nuvora aparece como respaldo, nunca compite con él.

- Usa el logotipo `nuvemeter-por-nuvora.svg` en portadas, pantalla de proyección, informes PDF, sitio web y materiales impresos.
- Dentro de la app (encabezados, celular del estudiante) basta `nuvemeter-logo.svg`; el respaldo aparece en el pie de página como texto: «Nuvemeter es un producto de la familia Nuvora».
- El respaldo se compone en el estilo `eyebrow` («POR NUVORA», mayúsculas, espaciado 0.18 em) en `text-muted`, alineado a la derecha bajo el logotipo.
- Nuvora no tiene un logotipo en este sistema: se escribe en texto. Cuando Nuvora entregue su marca, sustituye sólo el texto del respaldo; el logotipo de Nuvemeter no cambia.

## Logotipo

**Construcción.** Isotipo (nube con tres barras ascendentes) + logotipo en Plus Jakarta Sans ExtraBold: «nuve» en `text-primary` y «meter» en `brand-violet`. La base del texto se alinea con la base de la nube; la nube mide 1.4 veces la altura de las minúsculas.

**Versiones** (grupo de recursos *Logos*):

| Archivo | Cuándo usarlo |
| --- | --- |
| `nuvemeter-logo.svg` | Versión principal sobre `surface-page`, `surface-card` o `brand-mist`. |
| `nuvemeter-logo-dark.svg` | Sobre fondos oscuros (`surface-page` del tema oscuro, `brand-ink`). |
| `nuvemeter-por-nuvora.svg` / `-dark.svg` | Con respaldo Nuvora: portadas, proyección, impresos. |
| `nuvemeter-logo-mono-ink.svg` | Una tinta: sellos, documentos en blanco y negro, grabado. |
| `nuvemeter-logo-mono-white.svg` | Una tinta en blanco sobre `brand-violet` o fotografía oscura. |
| `nuvemeter-mark.svg` | Isotipo solo: ícono de app, favicon, avatar de redes. |
| `nuvemeter-mark-mono-ink.svg` / `-white.svg` | Isotipo a una tinta. |

**Área de protección.** Deja libre alrededor del logotipo un margen igual a la altura de la nube del isotipo × 0.5. Ningún texto, borde o imagen entra en esa zona.

**Tamaños mínimos.** Logotipo horizontal: 96 px de ancho en pantalla, 25 mm impreso. Isotipo: 16 px (favicon) y 8 mm impreso. Por debajo de 120 px de ancho, el respaldo «POR NUVORA» se omite.

**No hagas:** cambiar los colores de «nuve» y «meter», separar la nube del texto en el logotipo horizontal, poner el degradado de la nube sobre otro degradado, rotar o deformar, añadir sombras o contornos, escribir «NuveMeter», «Nuve Meter» o «NUVEMETER» en texto corrido. En texto se escribe **Nuvemeter**.

## Color

La paleta es un cielo de día: superficies casi blancas con un leve tinte violeta, un violeta protagonista y cinco acentos para dar alegría y distinguir opciones.

- **Proporción 70 / 20 / 10.** 70 % superficies (`surface-page`, `surface-card`), 20 % `brand-violet`, 10 % acentos (`brand-teal`, `brand-coral`, `brand-sun`, `brand-sky`, `brand-lime`).
- **Texto sobre color.** Sobre `brand-violet` usa `text-on-primary`. Sobre turquesa, coral, cielo, sol y brote usa `text-on-bright` (tinta), **nunca blanco**: el blanco no llega a 4.5:1 sobre esos tonos.
- **Significado fijo.** Turquesa = verdadero / en vivo / abrir. Coral = falso. Sol = 1.er lugar. Cielo = 2.º. Coral = 3.º. `state-success` y `state-danger` sólo comunican estado y siempre van con palabra o ícono.
- **Gráficas.** Usa `chart-1` a `chart-8` en ese orden, siempre igual para la misma opción durante una sesión. En tema claro las series 2 y 4 están oscurecidas a propósito para leerse como texto grande en la nube de palabras.
- **Tema oscuro.** Pensado para proyectores en salones con poca luz y para uso nocturno. `brand-violet` se aclara a #9b7dff y el texto encima pasa a tinta.
- **Degradado de marca.** Sólo dentro del isotipo (violeta → cielo → turquesa) y como resplandor de fondo muy suave en la proyección. No se usa en botones, textos ni fondos sólidos.

## Tipografía

Una sola familia: **Plus Jakarta Sans** (Google Fonts, licencia OFL), de 400 a 900. Geométrica y amable, con cifras claras para PIN y puntajes.

- Escribe en estilo oración: «Mis presentaciones», no «Mis Presentaciones».
- Títulos en 800; preguntas en proyección en 900 (`display-question`), máximo dos líneas.
- El PIN siempre en dos grupos de tres dígitos con espacio («740 788»), estilo `display-pin` en proyección y cifras tabulares en todas partes.
- Puntajes con separador de miles mexicano: «1,000 pts».
- `eyebrow` es el único estilo en mayúsculas.
- Ancho de línea de texto corrido: 60–70 caracteres.

## Forma y espacio

- Retícula base de 4 px (`space-1` … `space-12`). Margen lateral mínimo en celular: `space-4`.
- Botones, insignias, barras y chips en `radius-pill`. Tarjetas y fichas de respuesta en `radius-lg`. Campos en `radius-md`.
- Las tarjetas se separan del fondo con `line-border` y `shadow-card`; sólo la tarjeta protagonista de una vista lleva `shadow-lift`.
- Objetivos táctiles de al menos 44 × 44 px; las fichas de respuesta del celular miden 80 px de alto como mínimo.

## Iconografía

- Íconos de **Lucide** (trazo 2 px, extremos redondeados) en `currentColor`, a 16 px en botones y 20–24 px en tarjetas.
- Cada tipo de actividad tiene ícono y color fijos: Encuesta (barras, `chart-1`), Cuestionario (trofeo, `chart-4`), Nube de palabras (nube, `chart-2`), Pregunta abierta (globo de texto, `chart-5`), Verdadero o falso (interruptor, `chart-3`), Escala (deslizadores, `chart-6`), Ranking (lista numerada, `chart-7`), Preguntas anónimas (globo con signo, `chart-8`).
- Las fichas de respuesta combinan color **y forma** (triángulo, rombo, círculo, cuadrado) para que nadie dependa sólo del color.
- Sin emoji en la interfaz.

## Gráficas y resultados

- Barras horizontales en `radius-pill` sobre una pista `surface-muted`; etiqueta a la izquierda y «conteo · porcentaje» a la derecha en `data-count`.
- Al revelar un cuestionario: palomita en `state-success` junto a la correcta y las demás al 40 % de opacidad.
- Nube de palabras: tamaño proporcional a la raíz cuadrada de las menciones; se agrupan acentos y mayúsculas («Fotosíntesis» = «fotosintesis»).
- Escala: columnas por valor y promedio grande arriba. Ranking: conteo de Borda con número de lugar en círculo.
- Cada gráfica tiene una descripción textual oculta para lectores de pantalla.

## Movimiento

- Resortes suaves (rigidez 140, amortiguación 22) para barras y palabras que crecen; transiciones de vista de 200–350 ms con desplazamiento de 16–30 px.
- Un solo momento celebratorio: el podio sube en orden 3.º → 2.º → 1.º.
- Respeta `prefers-reduced-motion`: sin animaciones, sólo cambios de estado.

## Accesibilidad

- Todos los pares de texto de este sistema cumplen WCAG 2.1 AA en ambos temas (verificado: 48 pares, 0 fallos).
- Foco visible con `state-focus` (3 px sólidos, 2 px de separación).
- Los resultados se anuncian con `aria-live="polite"` en el celular; el temporizador no interrumpe al lector de pantalla.
- Ningún dato depende sólo del color: correcto lleva palomita, cada ficha su forma, cada estado su palabra.
