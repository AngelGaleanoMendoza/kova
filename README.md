# Kova Perfumería — sitio web

Tienda de perfumes en HTML, CSS y JavaScript sin dependencias ni build. Se abre `index.html` y funciona.

## La idea
Se compra por **aroma**, no por marca: el hero son seis tiras de familias olfativas (cítricos, aromáticos, dulces, frutales, florales, especiados) con la misma estética de los catálogos impresos de Kova. Al tocar una, el catálogo se filtra. El pedido se arma en un carrito de compras y se envía por WhatsApp con el total, nombre, ciudad y forma de pago (efectivo o transferencia).

## Diseño
- Cada sección es una "pantalla" con la composición de galería: título grande a la izquierda, línea corta a la derecha e imágenes en fila con pie de foto.
- Cada perfume tiene su propia pantalla (`#perfume/<id>`, se puede compartir el enlace): frasco, familia de aroma y ficha de compra, más tres perfumes parecidos. Se navega con las flechas del teclado.
- Colores del logo (amarillo `#FFD854` y carbón) con difuminados amarillos que se mueven con el scroll.
- Scroll suave con [Lenis](https://github.com/darkroomengineering/lenis) y apariciones con desenfoque. Todo se desactiva si el sistema pide reducir movimiento.
- Iconos SVG de trazo (estilo Lucide) definidos al inicio de `index.html`; no se usan emojis.

## Estructura
- `index.html` — página
- `css/styles.css` — estilos y tokens de marca (amarillo `#FFD854`, carbón `#1E1E1E`)
- `js/products.js` — **catálogo y configuración** (aquí se editan precios, agotados y el WhatsApp)
- `js/app.js` — filtros, detalle, carrito y mensaje de WhatsApp
- `assets/products/` — fotos de producto recortadas de los catálogos (nombre = `id` del producto)
- `assets/notes/` — fotos de las familias de aroma
- `assets/kova-logo.png` — wordmark KOVA con fondo transparente

## Pendientes
- Confirmar precio de 212 Sexy Women y 212 Women (en el catálogo están tapados por "Sold out"; quedó $90).
- El logo original dice "PEFUMERIA" (falta la R). En el sitio se usa solo "KOVA" + "Perfumería" escrito bien.

## Publicar
Cualquier hosting estático: Vercel, Netlify, GitHub Pages o Hostinger. Sube la carpeta completa.

## Frascos sin fondo

El inicio muestra cada perfume recortado, sin fondo, desde `assets/bottles/<id>.webp`. Para un perfume nuevo, genera su recorte con `python tools/recortar_frascos.py assets/products assets/bottles <id>` (instrucciones dentro del script). Si falta el recorte, se usa la foto normal.
