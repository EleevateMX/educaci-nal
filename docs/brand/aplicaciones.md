# Aplicaciones

Cómo se ve Nuvemeter en cada superficie. Las tres vistas del producto comparten tokens, pero cambian de escala.

## Pantalla de proyección

- Fondo `surface-page` con el resplandor «cielo» (violeta arriba a la izquierda, turquesa arriba a la derecha, coral abajo) al 14–22 %.
- Logotipo con respaldo `nuvemeter-por-nuvora.svg` arriba a la izquierda a 1.25×; arriba a la derecha, el contador de respuestas y una píldora con la dirección y el código.
- Sala de espera: código en `display-pin` (144 px), QR sobre placa blanca con `radius-xl`, y los nombres de quienes se unen como chips de colores `chart-1…8`.
- Pregunta en `display-question`; resultados con barras de 40 px de alto.
- Debe leerse a 8 m: nada por debajo de 20 px.

## Celular del estudiante

- Una decisión por pantalla. Encabezado con `nuvemeter-logo.svg` y pie con «Apodo · puntos».
- Fichas de respuesta de 80 px de alto, `radius-lg`, `shadow-tile`, color + forma, texto en `label` a 18 px.
- Estados de espera con un ícono animado y una frase en `heading-2`.

## Panel docente

- Encabezado fijo de 64 px, contenido a 1152 px de ancho máximo.
- Editor en tres columnas: actividades, formulario y «Vista del estudiante» dentro de un marco de celular con borde `brand-ink`.
- Controles en vivo en una barra: navegar, abrir/cerrar votación (turquesa), revelar (violeta), clasificación y «Finalizar» (`state-danger`).

## Informe PDF

- Banda superior `brand-violet` de 70 pt con «nuvemeter» en blanco y «Informe de sesión · Nuvora» a la derecha.
- Tablas con encabezado `tint-violet`, texto `brand-ink`, 9 pt. Pie: «Nuvemeter by Nuvora · página N de M».

## Ícono de app y favicon

- `nuvemeter-mark.svg` sobre `brand-mist` con 9 % de margen (192 y 512 px).
- Versión enmascarable: isotipo blanco sobre `brand-violet`, 60 % del lienzo.

## Cartel de aula y redes

- Cartel A4: logotipo con respaldo arriba, la promesa «Cada voz del aula, medida en vivo.» en `display-hero`, QR del docente y el código en `display-pin`.
- Publicaciones: fondo `brand-mist` o `brand-ink`, un solo acento por pieza, barras ascendentes como recurso gráfico (las tres barras del isotipo ampliadas en píldoras).
