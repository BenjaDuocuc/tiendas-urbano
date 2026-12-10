# Tiendas Urbano — Prototipo funcional

Prototipo funcional de una tienda de ropa femenina online para la empresa ficticia **Tiendas Urbano**, desarrollado para el curso de **Ingeniería de Requisitos**.

🔗 **Ver la página:** https://benjaduocuc.github.io/tiendas-urbano/

> Es un prototipo: los pagos, correos y envíos son **simulados**. Los datos (cuentas, carrito, pedidos) se guardan solo en el navegador de quien lo usa.
> Los correos que el sitio enviaría (activación, boletas, avisos y reportes) se ven en **Correos simulados**, en la franja superior o al pie de la página.

## Diseño de referencia

El prototipo se basa en los diseños de la carpeta [`docs/`](docs/):

| Versión móvil | Versión escritorio |
|---|---|
| ![Diseño móvil](docs/diseno-movil.jpeg) | ![Diseño escritorio](docs/diseno-escritorio.jpeg) |

## Qué se puede hacer

**Como clienta**
- Navegar 70 productos en 7 categorías, buscar (con sugerencias y sin importar tildes), filtrar por talla, rango de precio (desde y hasta) y color, y ordenar. El buscador también encuentra el contenido de "Quiénes somos".
- Marcar sus categorías preferidas y ver en la portada **sugerencias** según sus preferencias y compras.
- Guardar **varias direcciones** (Casa, Trabajo…) y elegirlas al pagar; el despacho se recalcula según la comuna.
- Ver la ficha de cada producto, elegir talla y cantidad, ver la foto en grande y guardar favoritos.
- Usar el carrito con cupones de descuento y barra de envío gratis.
- Registrarse con nombre, RUT (se valida el dígito verificador), correo y teléfono. La cuenta queda **pendiente** hasta activarla con la **clave temporal** que llega por correo (ver "Correos simulados"). También puede recuperar su contraseña.
- Pagar en 4 pasos: carrito, datos (despacho o retiro en tienda), método de pago y confirmación. El costo de despacho y la fecha estimada dependen de la comuna (Región Metropolitana o regiones).
- Pasar por una pasarela de pago simulada donde se elige si el banco **aprueba o rechaza** el pago. Si se rechaza, el pedido queda "Pendiente de pago" y se puede reintentar.
- Recibir y descargar la **boleta electrónica** de cada compra pagada.
- Revisar sus pedidos con su estado y fecha probable de envío, imprimir o descargar los resultados de búsqueda, compartir productos en X, Facebook, Instagram y YouTube, escribir por el formulario de contacto y leer las páginas de ayuda.

**Cupones de prueba:** `URBANO10` (10%), `BIENVENIDA` (15% desde $20.000), `ENVIOGRATIS`.

**Como personal de la tienda** (enlace "Panel del dueño" al pie de la página). Cuentas solo para la demostración:

| Rol | Correo | Contraseña | Ve |
|---|---|---|---|
| Dueño | `dueno@urbano.cl` | `dueno123` | Todo el panel |
| Encargado de bodega | `bodega@urbano.cl` | `bodega123` | Inventario y Salidas de bodega |
| Despachador | `despacho@urbano.cl` | `despacho123` | Despachos |

- **Resumen:** al entrar ve de un vistazo pedidos por preparar, productos agotados o con poco stock, mensajes y ventas, más una guía de "¿Qué quieres hacer?".
- **Inventario:** cantidad por talla con botones **+** y **−** (o escribiendo el número); se guarda solo. Filtros "Poco stock" y "Agotados".
- La tienda respeta el stock: tallas en 0 aparecen agotadas, avisa "¡Quedan solo N!", no deja comprar más de lo que hay y cada compra descuenta unidades.
- **Inventario (bodega):** registrar entradas de mercadería con producto, talla, cantidad, fecha y costo; queda un historial de movimientos con el responsable. Cada producto muestra su ubicación en bodega y hay una alerta de stock crítico.
- **Pedidos:** cambiar el estado (Pendiente de pago, Pagado, En preparación, Enviado / Listo para retiro, Entregado, Cancelado). La clienta lo ve en "Mis pedidos", recibe un correo y, al cancelar, las unidades vuelven al inventario.
- **Compras a proveedores:** registrar compras con proveedor, documento, productos, costos y fecha de llegada; quedan "En tránsito" (avisa si el documento está duplicado) y el stock sube recién cuando bodega registra la recepción.
- **Salidas de bodega:** el dueño autoriza la salida de cada pedido pagado (queda quién, cuándo y qué productos); bodega lo prepara o registra un faltante.
- **Despachos:** lista diaria de traslados con dirección, comuna y productos, filtro por comuna, impresión de la lista y de **etiquetas** (una o todas). Solo se despachan los pedidos autorizados y preparados completos.
- **Quiénes somos:** el dueño edita la información de la empresa, servicios, contacto, eventos y descuentos sin tocar código.
- **Reportes:** resumen de ventas y compras del día o de un período, exportable a Excel (CSV), reportes programados por correo (ventas, stock o despachos, diarios o semanales) y alertas por correo de cada venta y de stock crítico.
- **Ofertas con fecha de término:** al vencer, la oferta deja de mostrarse y el producto vuelve a su precio normal.
- Subir, editar, ocultar y borrar productos; cambiar precios, ofertas y stock; subir fotos arrastrándolas desde el escritorio.
- Editar los banners de la portada y ver mensajes de clientas y suscripciones al boletín.

## Cómo abrirlo en el computador

No necesita instalar nada: descarga el proyecto y abre `index.html` con el navegador.

## Accesibilidad y guía de estilo

- La página **Accesibilidad** (al pie) explica cómo el sitio cumple WCAG 2.0 nivel AA: teclado, lectores de pantalla, contraste, diseño adaptable y errores claros.
- La página **Guía de estilo** (al pie) muestra los colores, la tipografía y los componentes que comparten todas las pantallas.

## Pruebas automáticas

`pruebas.js` contiene 246 pruebas (navegación, búsqueda, carrito, cupones, registro y activación de cuenta, recuperación de contraseña, pago aprobado y rechazado, boleta, despacho por comuna, ofertas con vigencia, stock e inventario, estados de pedido, despachos, etiquetas, salidas de bodega, compras a proveedores, sugerencias, direcciones, contenido institucional, accesibilidad de todas las pantallas, reportes, roles del panel, intentos de inyectar código y una prueba con 400 acciones al azar).

1. Abre la tienda en el navegador.
2. Presiona `F12` y entra a la pestaña **Consola**.
3. Pega el contenido de `pruebas.js` y presiona Enter.

Al final muestra cuántas pruebas pasaron. Ojo: borra los datos guardados de la tienda en ese navegador.

## Estructura

```
index.html     Toda la tienda (HTML, CSS y JavaScript en un solo archivo)
pruebas.js     Pruebas automáticas
img/           Fotos de productos, banners y tarjetas
docs/          Diseños originales de referencia
```

## Créditos

- Fotos de productos y banners: [Unsplash](https://unsplash.com/license) y [Pexels](https://www.pexels.com/license/), de uso libre.
- Tipografías: Poppins y Dancing Script (Google Fonts).
- Las marcas, productos, precios y datos de contacto son ficticios.
