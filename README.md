# Portafolio de una página — Wilfredo Montalbán

Página estática (HTML + CSS + un `script.js` mínimo) con versión en inglés
(`index.html`) y español (`es.html`). Los tres CV en PDF están copiados en
`cv/` para que los botones de descarga funcionen al publicar.

## Movimiento

- Botones: el botón azul pasa a fondo blanco, borde y letras azules; el botón
  blanco pasa a fondo negro con letras blancas; los del panel oscuro se
  invierten de forma equivalente. Todo con transición suave.
- Insignia "Disponible": borde y resplandor verde con pulso (el punto también
  late).
- Entrada del hero escalonada, secciones que aparecen al hacer scroll
  (`IntersectionObserver` en `script.js`), tarjetas que se elevan al pasar el
  cursor, flechas que avanzan y brillo suave en el panel de contacto.
- Si el visitante tiene activado "reducir movimiento" en su sistema, las
  animaciones se desactivan y todo el contenido queda visible. Sin JavaScript,
  la página también se ve completa.

## Logo

- `logo-mark.svg`: monograma WM entrelazado en azul marino sobre transparente.
  Es el que se usa en el header (con un hover que lo inclina levemente y lo
  pasa a verde azulado).
- `favicon.svg`: el mismo monograma en blanco sobre un cuadrado azul marino
  redondeado, para la pestaña del navegador.
- `logo-lockup.svg`: firma horizontal completa en vectores (monograma + filete
  + "WILFREDO MONTALBÁN" + "WEB · E-COMMERCE · OPERATIONS"), lista para CV,
  correo o redes. No depende de fuentes instaladas.
- El monograma se armó a partir de los dos diseños de referencia (W y M
  serif entrelazadas), con contorno limpio y sin el fondo gris de las
  imágenes originales.
- La etiqueta de las referencias ("Consulting & Development" /
  "Development & Technology") se cambió por **Web · E-Commerce · Operations**
  para que el logo acompañe la búsqueda actual (VA técnico, operaciones
  web/e-commerce), sin encasillarlo solo como desarrollador.
- El pie de página usa el mismo sistema: monograma, filete vertical, nombre
  en serif mayúsculas y la línea descriptiva en verde azulado.

## Foto

- `foto.jpg`: retrato de Wilfredo en formato 4:5 (900 × 1125 px). Se armó
  recortando y reduciendo `Downloads\231513.jpg` (la foto de camisa oliva con
  botones, pared clara), sin filtros ni retoques de rasgos.
- Aparece al inicio de "Who I am" / "Quién soy", a la izquierda de los
  párrafos, con texto alternativo en ambos idiomas y carga diferida.
- Si se cambia por otra foto, mantener la proporción 4:5 y actualizar
  `width`/`height` en `index.html` y `es.html` si cambia el tamaño.

## Ver en local

Desde esta carpeta:

```
python -m http.server 8130
```

Abrir http://localhost:8130/ (inglés) o http://localhost:8130/es.html (español).

## Publicar gratis (cuando tengas cuenta)

- **GitHub Pages:** subir el contenido de esta carpeta a un repositorio y
  activar Pages (Settings → Pages → Deploy from branch). Queda en
  `https://<usuario>.github.io/<repositorio>/`.
- **Cloudflare Pages / Netlify Drop:** crear un sitio nuevo y arrastrar esta
  carpeta. No hace falta servidor ni base de datos.

## Contenido y honestidad

- Todo sale de los CV de `cv/` (junio 2014 – presente) y de la demo del bot de
  Café Andino, marcada como **Self-initiated demo** / **Demo propia**.
- No hay teléfono ni dirección exacta en la página; solo correo, LinkedIn y
  ubicación general (Cabudare, Lara, Venezuela).
- Líneas que conviene confirmar antes de publicar (vienen de los CV):
  sincronización Shopify ↔ TikTok Shop / Seller Center, coordinación con
  proveedores y almacén, y nombres exactos de las certificaciones.
- No publicar aquí la prueba de Coalition ni otros documentos de postulación.

## Editar

- Textos: `index.html` (inglés) y `es.html` (español).
- Estilos: `styles.css` (colores y espaciados en `:root`).
- CV: reemplazar los PDF en `cv/` manteniendo los mismos nombres de archivo.
- Logo: si se cambia el monograma, actualizarlo en `logo-mark.svg`,
  `favicon.svg`, `logo-lockup.svg` y en los `<svg class="brand-mark">` y
  `<svg class="footer-mark">` de `index.html` y `es.html`.
