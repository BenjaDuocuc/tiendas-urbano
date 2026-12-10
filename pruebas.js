/* =====================================================================
   PRUEBAS AUTOMÁTICAS — Tiendas Urbano (prototipo)
   Cómo usar: abre index.html en el navegador, abre la consola (F12)
   y pega este archivo completo. Al final muestra cuántas pruebas pasaron.
   Ojo: borra los datos guardados de la tienda en ese navegador.
   ===================================================================== */
(async () => {
  const KEY = 'tiendasUrbano.prototipo.v1';
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const ir = async h => { location.hash = h; await espera(120); };
  const estado = () => JSON.parse(localStorage.getItem(KEY) || '{}');
  const txt = () => document.body.innerText;
  const resultados = [];
  const ok = (nombre, cond, detalle = '') => { resultados.push({nombre, ok: !!cond, detalle}); window.__ultimaPrueba = nombre; };
  window.__resultadoPruebas = null; window.__errorPrueba = null;
  const errores = [];
  window.addEventListener('error', e => errores.push(e.message));
  window.confirm = () => true;   /* acepta los "¿Seguro?" del panel del dueño */
  window.print = () => {};        /* no abrir el diálogo de impresión durante las pruebas */
  window.descargar = (n, t) => { window.__descarga = {n, t}; };   /* no descargar archivos de verdad */
  const pagarYAprobar = async () => { $('[data-act=pagar]').click(); await espera(150); $('[data-act=pagoOk]').click(); await espera(150); };
  const fechaLocal = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const enviar = async (form, valores) => {
    Object.entries(valores).forEach(([k, v]) => {
      const el = form.elements[k];
      if (!el) return;
      if (el.type === 'checkbox') el.checked = v; else el.value = v;
    });
    form.requestSubmit(); await espera(150);
  };

  /* Empezar desde cero */
  localStorage.removeItem(KEY);
  S.users = []; S.cart = []; S.fav = []; S.orders = []; S.session = null; S.admin = false; S.news = []; S.mensajes = [];
  S.prods = null; S.slides = null; S.correos = []; S.movs = []; S.folio = 1000; S.alertas = {venta: true, stock: true};
  S.reportes = [{tipo: 'Ventas', frec: 'Diario', para: 'dueno@urbano.cl', ultimo: ''}];
  S.compras = []; S.contenidos = JSON.parse(JSON.stringify(CONTENIDOS)); compraLineas = []; dirEdit = null;
  PRODUCTS = JSON.parse(JSON.stringify(DEFAULT_PRODUCTS)); PRODUCTS.forEach(prepararStock); SLIDES = JSON.parse(JSON.stringify(DEFAULT_SLIDES));
  save();

  /* 1. Todas las páginas cargan */
  for (const h of ['#/inicio', '#/catalogo', '#/producto?id=1', '#/producto?id=9999', '#/producto?id=abc', '#/favoritos', '#/carrito',
                   '#/ayuda?t=faq', '#/ayuda?t=envios', '#/ayuda?t=cambios', '#/ayuda?t=tallas', '#/ayuda?t=nosotros', '#/ayuda?t=terminos',
                   '#/ayuda?t=privacidad', '#/ayuda?t=noexiste', '#/contacto', '#/login', '#/registro', '#/admin', '#/pagina-rara',
                   '#/correos', '#/recuperar', '#/activar', '#/boleta?id=nada']) {
    await ir(h);
    ok(`Carga ${h}`, document.getElementById('app').innerHTML.length > 200);
  }
  await ir('#/producto?id=9999'); ok('Producto inexistente muestra aviso', txt().includes('Producto no encontrado'));
  await ir('#/pagina-rara'); ok('Ruta desconocida muestra la portada', !!$('.hero'));

  /* 2. Títulos de pestaña */
  await ir('#/carrito'); ok('Título de pestaña del carrito', document.title.includes('carrito'));
  await ir('#/producto?id=2'); ok('Título de pestaña con nombre del producto', document.title.includes(prodById(2).name));

  /* 3. Búsqueda */
  await ir('#/catalogo?q=pantalon');
  ok('Buscar "pantalon" sin tilde encuentra "Pantalón"', $$('.pinfo h4').some(h => h.textContent.includes('Pantalón')));
  await ir('#/catalogo?q=vestido%20rosa');
  ok('Búsqueda con dos palabras', $$('.pinfo h4').some(h => h.textContent === 'Vestido Floral Rosa'));
  await ir('#/catalogo?q=' + encodeURIComponent('<img src=x onerror=alert(1)>'));
  ok('Búsqueda con código no inyecta HTML', !$('img[src="x"]') && txt().includes('No encontramos'));
  await ir('#/catalogo?q=zzzz'); ok('Sin resultados ofrece búsquedas sugeridas', $$('.empty .chip').length > 3);

  /* 4. Filtros y orden */
  await ir('#/catalogo?tipo=Vestidos&max=20000&orden=precio-asc');
  const precios = $$('.prices b').map(b => Number(b.textContent.replace(/\D/g, '')));
  ok('Filtro de precio máximo', precios.length > 0 && precios.every(x => x <= 20000));
  ok('Orden de menor a mayor precio', precios.every((x, i) => !i || precios[i - 1] <= x));
  ok('Botón "Limpiar filtros" visible', $$('a').some(a => a.textContent.includes('Limpiar filtros')));
  await ir('#/catalogo?tipo=Accesorios&talla=S');
  ok('Accesorios no aparecen al filtrar por talla S', $$('.pcard').length === 0);
  await ir('#/catalogo?oferta=1');
  ok('Filtro de ofertas solo muestra productos con descuento', $$('.pcard').length > 0 && $$('.pcard').every(c => c.querySelector('s')));

  /* 5. Ficha de producto */
  await ir('#/producto?id=51');
  ok('Accesorio: talla única y botón habilitado', txt().includes('Talla única') && !$('[data-act=agregarPdp]').disabled);
  await ir('#/producto?id=1');
  ok('Ropa: hay que elegir talla antes de agregar', $('[data-act=agregarPdp]').disabled);
  const agotada = $('.size:disabled');
  if (agotada) { agotada.click(); await espera(80); ok('Talla agotada no se puede elegir', !$('.size.on')); }
  window.scrollTo(0, 500); await espera(50);
  const y = window.scrollY;
  const tallaElegida = $$('.size:not(:disabled)').sort((a, b) => stockDe(prodById(1), b.dataset.s) - stockDe(prodById(1), a.dataset.s))[0];
  tallaElegida.click(); await espera(120);
  const topeTalla = Math.min(MAXQ, stockDe(prodById(1), tallaElegida.dataset.s));
  ok('Elegir talla NO hace saltar la página hacia arriba', y > 0 && Math.abs(window.scrollY - y) < 5, `antes ${y}, después ${window.scrollY}`);
  for (let i = 0; i < 15; i++) { $$('[data-act=pqty]')[1].click(); await espera(15); }
  ok(`Cantidad máxima = lo menor entre ${MAXQ} y el stock`, $('.qty span').textContent === String(topeTalla), `${$('.qty span').textContent} vs ${topeTalla}`);
  $('[data-act=agregarPdp]').click(); await espera(120);
  ok('Aparece "Ver carrito" después de agregar', !!$('.added a[href="#/carrito"]'));
  $('.size.on') || $('.size:not(:disabled)').click(); await espera(50);
  $('[data-act=agregarPdp]').click(); await espera(120);
  ok(`El carrito no pasa de ${MAXQ} por talla`, estado().cart.every(i => i.qty <= MAXQ));
  ok('Contador del carrito en el encabezado', $('.menu .badge, .bottomnav .badge') && Number(($('.menu .badge') || $('.bottomnav .badge')).textContent) >= 1);

  /* 6. Carrito */
  S.cart = []; save();
  addCart(2, 'M', 1); addCart(51, 'Única', 1);
  await ir('#/carrito');
  const esperado = prodById(2).price + prodById(51).price;
  ok('Subtotal correcto', txt().includes(fmt(esperado)));
  ok('Barra de envío gratis', !!$('.freebar'));
  ok('Enlace "Seguir comprando"', $$('a').some(a => a.textContent.includes('Seguir comprando')));
  const menos = $$('[data-act=qty][data-d="-1"]')[0]; menos.click(); await espera(120);
  ok('Bajar a cero elimina la línea', estado().cart.length === 1);
  await ir('#/carrito'); $$('[data-act=qty][data-d="1"]')[0].click(); await espera(80);
  ok('Subir cantidad en el carrito', estado().cart[0].qty === 2);

  /* 7. Favoritos */
  await ir('#/catalogo');
  $$('.pcard .heart')[0].click(); await espera(120);
  ok('Guardar favorito desde la tarjeta', estado().fav.length === 1);
  ok('Corazón queda marcado', $$('.pcard .heart')[0].classList.contains('on'));
  await ir('#/favoritos'); ok('Página de favoritos lista el producto', $$('.row').length === 1);
  $('[data-act=clearfav]').click(); await espera(120);
  ok('Vaciar favoritos', estado().fav.length === 0);

  /* 8. Redes sociales y pie de página */
  await ir('#/carrito'); const antes = location.hash;
  $('[data-act=social]') && $('[data-act=social]').click();
  await ir('#/inicio'); $('[data-act=social]').click(); await espera(80);
  ok('Íconos de redes no sacan de la página', location.hash === '#/inicio');
  ok('Ningún enlace del pie apunta a "#" vacío', $$('footer a').every(a => a.getAttribute('href') !== '#'));

  /* 9. Cuenta: registro con RUT, activación por correo con clave temporal, login y recuperación */
  await ir('#/checkout');
  ok('Checkout sin sesión pide iniciar sesión', location.hash.startsWith('#/login') && txt().includes('terminar tu compra'));
  $$('a').find(a => a.textContent === 'Crear cuenta').click(); await espera(150);
  ok('"Crear cuenta" conserva el destino', location.hash.includes('next=checkout'));
  const reg = {nombre: 'Ana Pérez', rut: '11.111.111-1', email: 'Ana@Prueba', tel: '+56 9 1234 5678', terms: true};
  await enviar($('#fRegistro'), {...reg, email: 'no-es-correo'});
  ok('Registro rechaza correo inválido', txt().includes('email válido'));
  await enviar($('#fRegistro'), {...reg, rut: '11.111.111-2'});
  ok('Registro valida el dígito verificador del RUT', txt().includes('RUT no válido') && $('#fRegistro input[name=rut]').getAttribute('aria-invalid') === 'true');
  await enviar($('#fRegistro'), {...reg, nombre: '', tel: '12'});
  ok('Registro marca cada campo con error', $$('#fRegistro .fld-err').length === 2 && !estado().users.length);
  await enviar($('#fRegistro'), reg);
  const ana = estado().users.find(u => u.email === 'ana@prueba');
  ok('Registro crea la cuenta "pendiente" sin iniciar sesión', ana && ana.estado === 'pendiente' && !estado().session);
  const correoAct = estado().correos[0];
  ok('Registro envía un correo con enlace de activación y clave temporal', correoAct.para === 'ana@prueba' && correoAct.parrafos.join(' ').includes(ana.temp) && correoAct.enlace.href.startsWith('#/activar'));
  await ir('#/login'); await enviar($('#fLogin'), {email: 'ana@prueba', pass: '1234'});
  ok('Una cuenta pendiente no puede iniciar sesión', !estado().session);
  await ir(correoAct.enlace.href);
  await enviar($('#fActivar'), {temp: 'XXXXXX', pass: '1234', pass2: '1234'});
  ok('Activación rechaza una clave temporal incorrecta', txt().includes('no es correcta'));
  await enviar($('#fActivar'), {temp: ana.temp.toLowerCase(), pass: '1234', pass2: '1235'});
  ok('Activación exige repetir la misma contraseña', txt().includes('no coinciden'));
  await enviar($('#fActivar'), {temp: ana.temp, pass: '1234', pass2: '1234'});
  ok('Activar la cuenta inicia sesión y vuelve al pago', location.hash === '#/checkout' && estado().session === 'ana@prueba' && estado().users[0].estado === 'activa');
  ok('La clave temporal sirve una sola vez', !estado().users[0].temp);
  ok('El menú muestra el nombre de la clienta', $$('nav.menu a').some(a => a.textContent.includes('Ana')));
  await ir('#/login'); await espera(80);
  ok('Con sesión iniciada, /login redirige', !location.hash.startsWith('#/login'));
  await ir('#/cuenta'); $('[data-act=logout]').click(); await espera(120);
  await ir('#/cuenta');
  ok('Después de cerrar sesión, "Mi cuenta" pide iniciar sesión', location.hash.startsWith('#/login'));
  await enviar($('#fLogin'), {email: 'ana@prueba', pass: 'mala'});
  const msgMalo = $('#fLogin .err').textContent;
  ok('Login con contraseña incorrecta avisa', msgMalo.includes('incorrectos'));
  await enviar($('#fLogin'), {email: 'nadie@x', pass: '1234'});
  ok('El mensaje de error no revela cuál dato está malo', $('#fLogin .err').textContent === msgMalo);
  await enviar($('#fLogin'), {email: '  ANA@PRUEBA ', pass: '1234'});
  ok('Login ignora mayúsculas y espacios', estado().session === 'ana@prueba');
  await ir('#/cuenta'); $('[data-act=logout]').click(); await espera(100);
  await ir('#/registro');
  await enviar($('#fRegistro'), {...reg, email: 'ana@prueba'});
  ok('No permite registrar un correo repetido y ofrece recuperar la clave', txt().includes('Ya existe una cuenta') && !!$('#fRegistro a[href^="#/recuperar"]'));
  await ir('#/recuperar');
  await enviar($('#fRecuperar'), {email: 'ana@prueba'});
  const correoRec = estado().correos[0];
  ok('Recuperar la contraseña envía un correo con instrucciones', correoRec.asunto.includes('Recupera') && correoRec.enlace.href.includes('r=1'));
  await ir(correoRec.enlace.href);
  await enviar($('#fActivar'), {temp: estado().users[0].temp, pass: '5678', pass2: '5678'});
  ok('La contraseña nueva queda guardada y se inicia sesión', estado().session === 'ana@prueba' && estado().users[0].pass === '5678');
  await ir('#/correos');
  ok('La bandeja de correos simulados muestra los correos enviados', $$('.mail').length >= 2 && txt().includes('Activa tu cuenta'));

  /* 10. Checkout: retiro en tienda, validaciones y pago */
  await ir('#/checkout');
  $('input[name=entrega][value=retiro]').click(); await espera(120);
  ok('Retiro en tienda deja el envío gratis', $$('.line').some(l => l.textContent.includes('Retiro en tienda') && l.textContent.includes('Gratis')));
  ok('Retiro en tienda oculta la dirección', !$('#fDatos input[name=dir]'));
  await enviar($('#fDatos'), {nombre: 'A', tel: '+56 9 1234 5678'});
  ok('Valida el nombre', $('#errDatos').textContent.includes('nombre'));
  await enviar($('#fDatos'), {nombre: 'Ana Pérez', tel: '12'});
  ok('Valida el teléfono', $('#errDatos').textContent.includes('teléfono'));
  $('input[name=entrega][value=domicilio]').click(); await espera(120);
  ok('Al cambiar a domicilio conserva el nombre escrito', $('#fDatos input[name=nombre]').value === 'Ana Pérez');
  await enviar($('#fDatos'), {nombre: 'Ana Pérez', tel: '+56 9 8765 4321', dir: '', comuna: 'Ñuñoa'});
  ok('Domicilio exige dirección', $('#errDatos').textContent.includes('dirección'));
  await enviar($('#fDatos'), {nombre: 'Ana Pérez', tel: '+56 9 8765 4321', dir: 'Irarrázaval 2000', comuna: 'Ñuñoa'});
  ok('Datos correctos pasan al paso de pago', !!$('[data-act=pagar]'));
  ok('Antes de pagar muestra dirección, fecha estimada y forma de pago', txt().includes('Irarrázaval 2000') && txt().includes('Fecha estimada de entrega') && txt().includes('Forma de pago'));
  const nPed = estado().orders.length;
  $('[data-act=pagar]').click(); await espera(150);
  ok('Pagar abre la pasarela y el sitio no pide datos de tarjeta', !!$('[data-act=pagoOk]') && !$('#app input[autocomplete^="cc-"], #app input[name*=tarjeta]'));
  $('[data-act=pagoOk]').click(); await espera(150);
  ok('Pago muestra confirmación con productos', txt().includes('Gracias por tu compra') && $$('.line').length >= 2);
  ok('Se crea exactamente un pedido y se vacía el carrito', estado().orders.length === nPed + 1 && estado().cart.length === 0);
  pagar(); await espera(80);
  ok('Pagar de nuevo con carrito vacío no crea otro pedido', estado().orders.length === nPed + 1);
  await ir('#/cuenta');
  ok('Mis pedidos muestra el pedido con detalle', $$('.ord-d').length === 1 && $('.ord-items').textContent.includes('Talla'));

  /* 11. Boletín y contacto */
  await ir('#/inicio');
  await enviar($('#fNews'), {email: 'ana@prueba'}); await enviar($('#fNews'), {email: 'ana@prueba'});
  ok('Boletín no duplica suscripciones', estado().news.length === 1);
  await ir('#/contacto');
  ok('Contacto rellena el correo de la sesión', $('#fContacto input[name=email]').value === 'ana@prueba');
  await enviar($('#fContacto'), {nombre: 'Ana', email: 'ana@prueba', mensaje: ''});
  ok('Contacto exige mensaje', $('#errContacto').textContent.includes('mensaje'));
  await enviar($('#fContacto'), {nombre: 'Ana', email: 'ana@prueba', mensaje: 'Quiero cambiar una talla'});
  ok('Contacto confirma envío', txt().includes('Mensaje enviado') && estado().mensajes.length === 1);

  /* 12. Panel del dueño */
  await ir('#/admin');
  await enviar($('#fAdminLogin'), {email: 'dueno@urbano.cl', pass: 'mala'});
  ok('Panel rechaza contraseña incorrecta', txt().includes('incorrectos'));
  await enviar($('#fAdminLogin'), {email: 'dueno@urbano.cl', pass: 'dueno123'});
  ok('Panel acepta al dueño y abre en el Resumen', $$('.rcard').length === 6 && !!$('.guia'));
  $('.guia [data-act=adIr][data-t=productos]').click(); await espera(100);
  ok('La guía del Resumen lleva a Productos', !!$('[data-act=adNuevo]'));
  $('[data-act=adNuevo]').click(); await espera(100);
  await enviar($('#fProducto'), {name: 'Polera Test', price: '10000', old: '9000', tipo: 'Poleras y Tops'});
  ok('Oferta con precio anterior menor se rechaza con explicación', $('#errProd').textContent.includes('MAYOR'));
  await enviar($('#fProducto'), {name: '<b>Polera</b> Test', price: '10000', old: '15000', tipo: 'Poleras y Tops', destacado: true, st_M: '5'});
  const nuevo = PRODUCTS[PRODUCTS.length - 1];
  ok('Producto nuevo se guarda', nuevo.name === '<b>Polera</b> Test' && nuevo.old === 15000);
  await ir('#/catalogo?q=polera%20test');
  ok('Nombre con HTML se muestra como texto (sin inyectar)', !$('.pinfo h4 b') && txt().includes('<b>Polera</b> Test'));
  ok('Producto sin foto muestra "Foto pendiente"', txt().includes('Foto pendiente'));
  await ir('#/inicio');
  ok('Producto destacado aparece en la portada', txt().includes('<b>Polera</b> Test'));
  addCart(nuevo.id, 'M', 1); S.fav.push(nuevo.id); save();
  await ir('#/admin'); await espera(50);
  $$('.arow').find(r => r.textContent.includes(nuevo.name)).querySelector('[data-act=adBorrar]').click(); await espera(150);
  ok('Borrar elimina el producto del panel', !PRODUCTS.some(p => p.id === nuevo.id));
  await ir('#/carrito');
  ok('Borrar un producto lo saca del carrito', !txt().includes(nuevo.name));
  await ir('#/favoritos'); ok('Borrar un producto lo saca de favoritos', !txt().includes(nuevo.name));
  await ir('#/admin'); $('[data-act=adTab][data-t=banners]').click(); await espera(100);
  await enviar($('#fBanners'), {t1_0: 'Verano 2026'});
  await ir('#/inicio'); ok('Banner editado se ve en la portada', $('.hero h1').textContent === 'Verano 2026');
  await ir('#/admin'); $('[data-act=adTab][data-t=ajustes]').click(); await espera(80);
  $('[data-act=adRestaurar]').click(); await espera(120);
  await ir('#/inicio'); ok('Restaurar vuelve a los datos originales', $('.hero h1').textContent === DEFAULT_SLIDES[0].t1 && PRODUCTS.length === 70);

  /* 13. Cupones de descuento */
  S.admin = false; S.cart = []; S.cupon = ''; save();
  addCart(2, 'M', 1);                     /* $6.990: bajo el mínimo de BIENVENIDA */
  await ir('#/carrito');
  await enviar($('#fCupon'), {codigo: 'NOEXISTE'});
  ok('Cupón inexistente avisa', $('#errCupon').textContent.includes('no existe'));
  await enviar($('#fCupon'), {codigo: '  urbano10 '});
  let t = totales(false);
  ok('Cupón acepta minúsculas y espacios', S.cupon === 'URBANO10' && t.desc === Math.round(prodById(2).price * 0.1));
  ok('Carrito muestra la línea de descuento', !!$('.line.desc'));
  $('[data-act=quitarCupon]').click(); await espera(100);
  ok('Quitar cupón', !S.cupon && !$('.line.desc'));
  await enviar($('#fCupon'), {codigo: 'BIENVENIDA'});
  ok('Cupón con mínimo avisa cuánto falta', $('.cupon-ok').textContent.includes('te faltan') && totales(false).desc === 0);
  addCart(11, 'M', 1); await ir('#/inicio'); await ir('#/carrito');
  t = totales(false);
  ok('Al llegar al mínimo, el cupón se aplica solo', t.valido && t.desc === Math.round(t.sub * 0.15));
  $('[data-act=quitarCupon]').click(); await espera(80);
  await enviar($('#fCupon'), {codigo: 'ENVIOGRATIS'});
  ok('ENVIOGRATIS deja el envío en cero', totales(false).envio === 0);
  S.session = S.session || 'ana@prueba'; save();
  await ir('#/checkout');
  const totalEsperado = totales(false).total;
  await enviar($('#fDatos'), {nombre: 'Ana Pérez', tel: '+56 9 8765 4321', dir: 'Irarrázaval 2000', comuna: 'Ñuñoa'});
  await pagarYAprobar();
  ok('El pedido guarda el total con cupón', S.orders[0].total === totalEsperado && S.orders[0].cupon === 'ENVIOGRATIS');
  ok('El cupón se usa una sola vez', !S.cupon);

  /* 14. Buscador con sugerencias */
  await ir('#/inicio');
  const caja = $('#fSearch input');
  caja.value = 'ves'; caja.dispatchEvent(new Event('input', {bubbles: true}));
  ok('Sugerencias al escribir', !$('#sugg').hidden && $$('#sugg a').length >= 2);
  ok('Sugerencia de categoría', $$('#sugg a').some(a => a.textContent.includes('Categoría')));
  caja.value = 'zzzz'; caja.dispatchEvent(new Event('input', {bubbles: true}));
  ok('Sin coincidencias lo dice', $('#sugg').textContent.includes('Sin coincidencias'));
  caja.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
  ok('Escape cierra las sugerencias', $('#sugg').hidden);
  caja.value = 'jeans'; caja.dispatchEvent(new Event('input', {bubbles: true}));
  caja.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowDown', bubbles: true}));
  ok('Flecha abajo recorre las sugerencias', document.activeElement && document.activeElement.closest('#sugg'));

  /* 15. Banner: avanzar no borra lo que se está escribiendo */
  await ir('#/inicio');
  $('#fNews input').value = 'escribiendo@ahora';
  const titulo0 = $('.hero h1').textContent;
  $('[data-act=slide][data-d="1"]').click(); await espera(50);
  ok('El banner cambia', $('.hero h1').textContent !== titulo0);
  ok('Cambiar el banner no borra el formulario', $('#fNews input').value === 'escribiendo@ahora');

  /* 16. Vistos recientemente, foto ampliada, últimas unidades */
  S.vistos = []; save();
  for (const id of [12, 25, 6]) await ir('#/producto?id=' + id);
  const pocas = PRODUCTS.find(p => stockTotal(p) > 0 && stockTotal(p) <= POCO);
  if (pocas) { await ir('#/producto?id=' + pocas.id); ok('Ficha avisa "Quedan solo…" cuando hay poco stock', txt().includes('Quedan solo ' + stockTotal(pocas))); }
  await ir('#/inicio');
  ok('Portada muestra "Vistos recientemente"', txt().includes('Vistos recientemente') && txt().includes(prodById(25).name));
  await ir('#/producto?id=12');
  $('.pdp-img').click(); await espera(60);
  ok('La foto se abre en grande', !!$('.lightbox img'));
  document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
  ok('Escape cierra la foto', !$('.lightbox') && document.body.style.overflow === '');
  $('.pdp-img').click(); await espera(60);
  await ir('#/catalogo');
  ok('Cambiar de página cierra la foto', !$('.lightbox'));

  /* 17. Contadores, volver arriba y accesibilidad */
  S.fav = [3, 4]; save(); await ir('#/inicio');
  ok('Contador de favoritos en el menú', $$('nav a[href="#/favoritos"] .badge').some(b => b.textContent === '2'));
  $('[data-act=saltar]').click();
  ok('"Saltar al contenido" lleva el foco al contenido', document.activeElement && document.activeElement.id === 'contenido');
  ok('Menú marca la página actual', !!$('nav a[aria-current="page"]'));
  ok('Botón "volver arriba" existe', !!$('.totop'));

  /* 18. Panel del dueño: pedidos, mensajes y buscador */
  S.admin = true; save(); AD = {tab: 'productos', edit: null, filtro: 'todos'};
  await ir('#/admin');
  const busc = $('#adBuscar');
  busc.value = 'vestido'; busc.dispatchEvent(new Event('input', {bubbles: true}));
  const visibles = $$('.arow').filter(r => !r.hidden);
  ok('Buscador del panel filtra productos', visibles.length === 10 && visibles.every(r => norm(r.textContent).includes('vestido')));
  ok('Buscador del panel actualiza el contador', $('#adCuenta').textContent.startsWith('10'));
  $('[data-act=adTab][data-t=pedidos]').click(); await espera(80);
  ok('Pestaña Pedidos lista los pedidos', $$('.ped').length === S.orders.length && txt().includes('ticket promedio'));
  $('[data-act=adTab][data-t=mensajes]').click(); await espera(80);
  ok('Pestaña Mensajes muestra mensajes y suscritas', txt().includes('Quiero cambiar una talla') && txt().includes('Suscritas al boletín'));
  S.admin = false; save();

  /* 19. Stock e inventario */
  S.admin = true; S.cart = []; S.cupon = ''; S.session = 'ana@prueba'; save();
  AD = {tab: 'inventario', edit: null, filtro: 'todos'}; location.hash = '#/inicio'; await espera(80);
  await ir('#/admin');
  ok('Inventario muestra una fila por producto', $$('.inv [data-stock]').length > 0 && txt().includes('Inventario'));
  const cajaSt = $('input[data-stock="2"][data-s="M"]');
  cajaSt.value = '2'; cajaSt.dispatchEvent(new Event('change', {bubbles: true})); await espera(60);
  ok('Escribir el stock lo guarda', prodById(2).stock.M === 2 && estado().prods.find(p => p.id === 2).stock.M === 2);
  $('[data-act=stCambia][data-id="2"][data-s="M"][data-d="1"]').click(); await espera(60);
  ok('Botón + suma una unidad', prodById(2).stock.M === 3 && $('input[data-stock="2"][data-s="M"]').value === '3');
  $('input[data-stock="2"][data-s="M"]').value = '-5';
  $('input[data-stock="2"][data-s="M"]').dispatchEvent(new Event('change', {bubbles: true})); await espera(60);
  ok('Stock negativo queda en 0', prodById(2).stock.M === 0);
  $('[data-act=stCambia][data-id="2"][data-s="M"][data-d="-1"]').click(); await espera(60);
  ok('Botón − no baja de 0', prodById(2).stock.M === 0);
  cambiarStock(2, 'M', 3);
  $('[data-act=adFiltro][data-f=agotados]').click(); await espera(80);
  ok('Filtro "Agotados" muestra solo productos sin stock', $$('.inv .arow, .inv > *').length >= 0 && PRODUCTS.filter(p => !stockTotal(p)).every(p => txt().includes(p.name)));
  await ir('#/producto?id=2');
  [...$$('.size')].find(b => b.dataset.s === 'M').click(); await espera(60);
  ok('La ficha avisa cuántas quedan', txt().includes('Quedan solo 3'));
  for (let i = 0; i < 8; i++) { $$('[data-act=pqty]')[1].click(); await espera(10); }
  ok('No se puede elegir más que el stock', $('.qty span').textContent === '3');
  $('[data-act=agregarPdp]').click(); await espera(100);
  ok('Agregar respeta el stock', enCarroDe(2, 'M') === 3);
  ok('No se puede agregar más de lo que hay', addCart(2, 'M', 1) === 0 && enCarroDe(2, 'M') === 3);
  await ir('#/checkout');
  await enviar($('#fDatos'), {nombre: 'Ana Pérez', tel: '+56 9 8765 4321', dir: 'Irarrázaval 2000', comuna: 'Ñuñoa'});
  await pagarYAprobar();
  ok('Comprar descuenta el stock', prodById(2).stock.M === 0);
  ok('El pedido pagado queda "Pagado"', S.orders[0].estado === 'Pagado');
  await ir('#/producto?id=2');
  ok('Talla vendida queda agotada en la ficha', [...$$('.size')].find(b => b.dataset.s === 'M').disabled);
  await ir('#/cuenta');
  ok('La clienta ve el estado del pedido', txt().includes('Pagado'));
  await ir('#/admin'); $('[data-act=adTab][data-t=pedidos]').click(); await espera(80);
  const sel = $(`select[data-estado="${S.orders[0].id}"]`);
  sel.value = 'Enviado'; sel.dispatchEvent(new Event('change', {bubbles: true})); await espera(80);
  ok('El dueño cambia el estado del pedido', S.orders[0].estado === 'Enviado' && estado().orders[0].estado === 'Enviado');
  ok('Al cambiar el estado, la clienta recibe un aviso por correo', S.correos[0].para === 'ana@prueba' && S.correos[0].asunto.includes('Enviado'));
  const sel2 = $(`select[data-estado="${S.orders[0].id}"]`);
  sel2.value = 'Cancelado'; sel2.dispatchEvent(new Event('change', {bubbles: true})); await espera(80);
  ok('Cancelar un pedido devuelve el stock', prodById(2).stock.M === 3);
  const sel3 = $(`select[data-estado="${S.orders[0].id}"]`);
  sel3.value = 'Pagado'; sel3.dispatchEvent(new Event('change', {bubbles: true})); await espera(80);
  ok('Reactivar un pedido cancelado vuelve a descontar', prodById(2).stock.M === 0);
  /* Carrito con más unidades que el stock se ajusta solo */
  cambiarStock(2, 'M', 5); S.cart = [{id: 2, size: 'M', qty: 4}]; save();
  cambiarStock(2, 'M', 1);
  await ir('#/carrito');
  ok('Si baja el stock, el carrito se ajusta', S.cart.length === 1 && S.cart[0].qty === 1);
  cambiarStock(2, 'M', 0); await ir('#/inicio'); await ir('#/carrito');
  ok('Si se agota, sale del carrito', !S.cart.some(i => i.id === 2 && i.size === 'M'));
  /* Ocultar producto */
  AD = {tab: 'productos', edit: null, filtro: 'todos'}; await ir('#/inicio'); await ir('#/admin');
  $('[data-act=adOcultar][data-id="3"]').click(); await espera(80);
  ok('Ocultar saca el producto de la tienda', prodById(3).oculto && !filtrar(new URLSearchParams('')).some(p => p.id === 3));
  await ir('#/producto?id=3');
  ok('Ficha de producto oculto avisa que no está disponible', txt().includes('no está disponible'));
  await ir('#/admin'); $('[data-act=adOcultar][data-id="3"]').click(); await espera(80);
  ok('Mostrar de nuevo lo devuelve a la tienda', !prodById(3).oculto && filtrar(new URLSearchParams('')).some(p => p.id === 3));
  /* Producto agotado completo */
  sizesOf(prodById(4)).forEach(s => cambiarStock(4, s, 0));
  await ir('#/catalogo');
  ok('Producto agotado se marca y va al final del catálogo', filtrar(new URLSearchParams('')).slice(-1)[0].id === 4 && txt().includes('Agotado'));
  await ir('#/producto?id=4');
  ok('Producto agotado no se puede comprar', $('[data-act=agregarPdp]').disabled && txt().includes('agotado'));
  /* Stock en el formulario de edición */
  AD = {tab: 'productos', edit: 4, filtro: 'todos'}; await ir('#/inicio'); await ir('#/admin');
  await enviar($('#fProducto'), {st_S: '7'});
  ok('Formulario de producto guarda el stock por talla', prodById(4).stock.S === 7);
  S.admin = false; S.cart = []; save();

  /* 20. Criterios del Sprint 1: pago rechazado, boleta, despacho por comuna, ofertas, despachos, bodega, reportes y roles */
  const hoy = fechaLocal(new Date()), ayerD = new Date(); ayerD.setDate(ayerD.getDate() - 1); const ayer = fechaLocal(ayerD);
  S.admin = false; S.cart = []; S.cupon = ''; S.session = 'ana@prueba'; save();
  cambiarStock(2, 'S', 6); addCart(2, 'S', 1);
  await ir('#/checkout');
  await enviar($('#fDatos'), {nombre: 'Ana Pérez', tel: '+56 9 8765 4321', dir: 'Av. Alemania 0450', comuna: 'Temuco'});
  ok('El despacho a regiones cuesta más que en Santiago', totales(false).envio === COSTO_REGIONES && COSTO_REGIONES > COSTO_ENVIO);
  const stockS = stockDe(prodById(2), 'S');
  $('[data-act=pagar]').click(); await espera(150);
  $('[data-act=pagoNo]').click(); await espera(150);
  const rech = S.orders[0];
  ok('Pago rechazado deja el pedido "Pendiente de pago" y muestra el motivo', rech.estado === 'Pendiente de pago' && txt().includes('rechazó') && !!$('[data-act=reintentar]'));
  ok('Pago rechazado no descuenta stock', stockDe(prodById(2), 'S') === stockS);
  await ir('#/cuenta');
  ok('Mis pedidos ofrece reintentar el pago pendiente', !!$(`[data-act=reintentar][data-o="${rech.id}"]`));
  $(`[data-act=reintentar][data-o="${rech.id}"]`).click(); await espera(200);
  ok('Reintentar abre otra vez la pasarela de pago', location.hash === '#/checkout' && !!$('[data-act=pagoOk]'));
  $('[data-act=pagoOk]').click(); await espera(150);
  ok('Al aprobar, el pedido queda "Pagado" y el stock se descuenta una sola vez', S.orders[0].estado === 'Pagado' && stockDe(prodById(2), 'S') === stockS - 1);
  ok('Se emite la boleta electrónica', !!S.orders[0].boleta && txt().includes('boleta electrónica N°'));
  ok('La boleta llega por correo a la clienta', S.correos.some(c => c.para === 'ana@prueba' && c.asunto.includes('boleta') && c.enlace.href.includes(rech.id)));
  ok('El dueño recibe una alerta por correo de la venta', S.correos.some(c => c.para === DUENO.email && c.asunto.includes('Nueva venta') && c.asunto.includes(rech.id)));
  await ir('#/boleta?id=' + rech.id);
  ok('La boleta muestra folio, detalle e IVA', txt().includes('BOLETA ELECTRÓNICA') && txt().includes('IVA') && txt().includes(prodById(2).name));
  await ir('#/cuenta');
  ok('Al abrir un pedido se ve la fecha probable de envío', $$('.ord-d').some(d => d.textContent.includes(rech.id) && d.querySelector('.ord-items').textContent.includes('Fecha probable de envío')));
  S.session = null; save(); await ir('#/boleta?id=' + rech.id);
  ok('Sin sesión no se puede ver una boleta', !txt().includes('BOLETA ELECTRÓNICA'));
  S.session = 'ana@prueba'; save();

  /* Ofertas con fecha de término */
  const ofe = PRODUCTS.find(p => p.old && !p.oculto);
  ofe.hasta = ayer;
  ok('Una oferta vencida no aparece en Ofertas', !filtrar(new URLSearchParams('oferta=1')).some(p => p.id === ofe.id));
  ok('Una oferta vencida vuelve al precio normal', precio(ofe) === ofe.old && disc(ofe) === 0);
  ofe.hasta = hoy;
  ok('Una oferta vigente hasta hoy se mantiene', precio(ofe) === ofe.price && filtrar(new URLSearchParams('oferta=1')).some(p => p.id === ofe.id));
  const manana = new Date(); manana.setDate(manana.getDate() + 1); ofe.hasta = ''; ofe.desde = fechaLocal(manana);
  ok('Una oferta que todavía no empieza no se muestra', disc(ofe) === 0 && precio(ofe) === ofe.old);
  ofe.desde = '';
  S.admin = true; AD = {tab: 'productos', edit: ofe.id, filtro: 'todos'}; await ir('#/inicio'); await ir('#/admin');
  await enviar($('#fProducto'), {desde: hoy, hasta: ayer});
  ok('Las fechas de la oferta deben estar en orden', $('#errProd').textContent.includes('fecha de inicio'));
  await enviar($('#fProducto'), {desde: ayer, hasta: hoy, ubic: 'Pasillo Z, estante 9'});
  ok('El dueño define la vigencia de la oferta y la ubicación en bodega', prodById(ofe.id).desde === ayer && prodById(ofe.id).hasta === hoy && prodById(ofe.id).ubic === 'Pasillo Z, estante 9' && disc(prodById(ofe.id)) > 0);

  /* Salidas de bodega (HU21), despachos (HU10) y etiquetas (HU19) */
  const irTab = async t => { AD = {tab: t, edit: null, filtro: 'todos'}; await ir('#/inicio'); await ir('#/admin'); };
  await irTab('despachos');
  ok('Despachos lista el pedido pagado con dirección y productos', txt().includes(rech.id) && txt().includes('Av. Alemania 0450') && txt().includes('Temuco'));
  ok('Un pedido sin autorización no se puede despachar', $(`[data-act=despachar][data-o="${rech.id}"]`).disabled && txt().includes('Esperando autorización'));
  await irTab('salidas');
  prepararPedido(rech.id); await espera(60);
  ok('Bodega no puede preparar un pedido sin autorización del dueño', !S.orders.find(o => o.id === rech.id).preparado);
  $(`[data-act=autorizar][data-o="${rech.id}"]`).click(); await espera(120);
  const aut = S.orders.find(o => o.id === rech.id).autorizado;
  ok('La autorización registra quién, cuándo y qué productos', aut && aut.quien === 'Dueño' && !!aut.fecha && aut.productos.includes(prodById(2).name));
  await enviar($(`form.fFaltante[data-o="${rech.id}"]`), {texto: 'Falta 1 unidad talla S'});
  ok('Bodega registra un faltante y el pedido queda incompleto', !!S.orders.find(o => o.id === rech.id).faltante);
  await irTab('despachos');
  ok('Un pedido incompleto no aparece como listo para despachar', $(`[data-act=despachar][data-o="${rech.id}"]`).disabled && txt().includes('Incompleto'));
  await irTab('salidas');
  $(`[data-act=preparar][data-o="${rech.id}"]`).click(); await espera(120);
  ok('Bodega marca el pedido como preparado', listoDespacho(S.orders.find(o => o.id === rech.id)));
  await irTab('despachos');
  ok('Despachos ofrece imprimir la etiqueta de cada pedido y todas las del día', !!$(`a[href="#/etiquetas?id=${rech.id}"]`) && !!$('a[href="#/etiquetas"]'));
  await ir('#/etiquetas?id=' + rech.id);
  ok('La etiqueta tiene número de pedido, nombre, teléfono, dirección y comuna', ['Ana Pérez', '8765 4321', 'Av. Alemania 0450', 'TEMUCO'].every(t => txt().includes(t)) && $$('.etiqueta').length === 1);
  S.orders.push({id: 'UR-000001', email: 'ana@prueba', estado: 'Pendiente de pago', items: [], datos: {}, total: 1000, fecha: '-'}); save();
  await ir('#/etiquetas?id=UR-000001');
  ok('Un pedido sin pago aprobado no genera etiqueta', txt().includes('no tiene pago aprobado') && !$('.etiqueta'));
  S.orders = S.orders.filter(o => o.id !== 'UR-000001'); save();
  await ir('#/etiquetas');
  ok('"Imprimir todas" genera una etiqueta por cada pedido de la lista', $$('.etiqueta').length >= 1 && $$('.etiqueta').length === S.orders.filter(o => !o.retiro && ['Pagado', 'En preparación'].includes(o.estado)).length);
  await irTab('despachos');
  $(`[data-act=despachar][data-o="${rech.id}"]`).click(); await espera(120);
  ok('"Marcar despachado" cambia el estado a "Enviado"', S.orders.find(o => o.id === rech.id).estado === 'Enviado');
  $(`[data-act=entregar][data-o="${rech.id}"]`).click(); await espera(120);
  ok('"Marcar entregado" cambia el estado y avisa a la clienta por correo', S.orders.find(o => o.id === rech.id).estado === 'Entregado' && S.correos.some(c => c.para === 'ana@prueba' && c.asunto.includes('Entregado')));
  S.orders.forEach(o => { if (['Pagado', 'En preparación', 'Enviado'].includes(o.estado)) o.estado = 'Entregado'; }); save();
  await ir('#/inicio'); await ir('#/admin');
  ok('Sin traslados, Despachos lo indica', txt().includes('No hay traslados para hoy'));

  /* Bodega */
  AD = {tab: 'inventario', edit: null, filtro: 'todos'}; await ir('#/inicio'); await ir('#/admin');
  const s0 = stockDe(prodById(7), 'L');
  await enviar($('#fEntrada'), {prod: '7', talla: 'L', cant: '5', fecha: hoy, costo: '4000'});
  ok('Registrar una entrada de mercadería suma al stock', stockDe(prodById(7), 'L') === s0 + 5);
  ok('La entrada queda registrada con fecha y responsable', S.movs[0].motivo === 'Entrada de mercadería' && S.movs[0].cambio === 5 && S.movs[0].fecha === hoy && S.movs[0].quien === 'Dueño' && txt().includes('Últimos movimientos'));
  await enviar($('#fEntrada'), {prod: '51', talla: 'M', cant: '2', fecha: hoy});
  ok('La entrada valida que la talla exista para ese producto', $('#errEntrada').textContent.includes('talla única'));
  ok('El inventario muestra la ubicación en bodega', txt().includes('Ubicación:'));
  sizesOf(prodById(8)).forEach(t => cambiarStock(8, t, 5));
  cambiarStock(8, 'M', 1);
  ok('Un producto que llega a stock crítico avisa al dueño por correo', S.correos.some(c => c.asunto.includes('Stock crítico') && c.asunto.includes(prodById(8).name)));
  await ir('#/inicio'); await ir('#/admin');
  ok('El inventario muestra la alerta de stock crítico', txt().includes('Alerta de stock crítico'));

  /* Reportes */
  AD = {tab: 'reportes', edit: null, filtro: 'todos'}; rango = {desde: '', hasta: ''}; await ir('#/inicio'); await ir('#/admin');
  const vendidoHoy = S.orders.filter(o => esVenta(o) && o.fechaISO === hoy).reduce((a, o) => a + o.total, 0);
  ok('Reportes muestra por defecto el resumen de hoy (ventas)', txt().includes('Resumen de hoy') && txt().includes(fmt(vendidoHoy)));
  ok('El resumen incluye las compras con su costo', txt().includes(fmt(20000)));
  await enviar($('#fRango'), {desde: '2020-01-01', hasta: '2020-01-31'});
  ok('Elegir un rango de fechas cambia el resumen', txt().includes('Resumen del 01-01-2020 al 31-01-2020') && txt().includes('No hay ventas en este período'));
  $('[data-act=exportar]').click(); await espera(50);
  ok('El resumen se exporta a un archivo descargable', window.__descarga && window.__descarga.n.endsWith('.csv') && window.__descarga.t.includes('Total ventas'));
  await enviar($('#fRango'), {desde: hoy, hasta: hoy});
  ok('Al abrir el panel se envía el reporte diario programado', S.correos.some(c => c.asunto.includes('Reporte diario de ventas')));
  await enviar($('#fReporte'), {tipo: 'Stock', frec: 'Semanal', para: 'nada'});
  ok('Programar un reporte exige un correo válido', $('#errReporte').textContent.includes('correo'));
  await enviar($('#fReporte'), {tipo: 'Stock', frec: 'Semanal', para: 'dueno@urbano.cl'});
  ok('El dueño programa un reporte tipo y le llega por correo', S.reportes.some(x => x.tipo === 'Stock' && x.frec === 'Semanal' && x.ultimo === hoy) && S.correos.some(c => c.asunto.includes('Reporte semanal de stock')));
  const nCorreos = S.correos.length;
  $$('[data-act=repEnviar]')[0].click(); await espera(80);
  ok('"Enviar ahora" manda el reporte por correo', S.correos.length === nCorreos + 1);

  /* Roles: bodega y despacho ven solo lo suyo */
  S.admin = false; save(); await ir('#/inicio'); await ir('#/admin');
  await enviar($('#fAdminLogin'), {email: 'despacho@urbano.cl', pass: 'despacho123'});
  ok('El despachador solo ve Despachos', $$('[data-act=adTab]').map(b => b.dataset.t).join() === 'despachos,ajustes');
  $('[data-act=adTab][data-t=ajustes]').click(); await espera(60);
  ok('Bodega y despacho no pueden restaurar la tienda', !$('[data-act=adRestaurar]'));
  $('[data-act=adSalir]').click(); await espera(80); await ir('#/admin');
  await enviar($('#fAdminLogin'), {email: 'bodega@urbano.cl', pass: 'bodega123'});
  ok('El encargado de bodega solo ve Inventario y Salidas', $$('[data-act=adTab]').map(b => b.dataset.t).join() === 'inventario,salidas,ajustes');
  S.orders.push({id: 'UR-000002', email: 'ana@prueba', estado: 'Pagado', items: [{id: 2, nombre: prodById(2).name, talla: 'S', qty: 1, precio: 1}], datos: {comuna: 'Ñuñoa'}, total: 1, fecha: '-'}); save();
  $('[data-act=adTab][data-t=salidas]').click(); await espera(80);
  ok('Bodega no puede autorizar salidas', !$('[data-act=autorizar]') && txt().includes('Esperando autorización del dueño'));
  autorizarSalida('UR-000002');
  ok('Solo el dueño autoriza (también por código)', !S.orders.find(o => o.id === 'UR-000002').autorizado);
  S.orders = S.orders.filter(o => o.id !== 'UR-000002'); save();
  $('[data-act=adTab][data-t=inventario]').click(); await espera(80);
  await enviar($('#fEntrada'), {prod: '7', talla: 'L', cant: '1', fecha: hoy});
  ok('La entrada queda a nombre del encargado de bodega', S.movs[0].quien === 'Encargado de bodega');
  S.admin = false; save();

  /* Catálogo imprimible y redes sociales */
  await ir('#/catalogo?q=vestido');
  $('[data-act=descargarLista]').click(); await espera(50);
  ok('Los resultados de búsqueda se pueden descargar', window.__descarga.n.endsWith('.txt') && window.__descarga.t.includes('Vestido'));
  ok('Los resultados de búsqueda se pueden imprimir', !!$('[data-act=imprimir]'));
  await ir('#/producto?id=1');
  ok('La ficha permite compartir en X, Facebook, Instagram y YouTube', ['Compartir en X', 'Compartir en Facebook', 'Abrir Instagram', 'Abrir YouTube'].every(l => $(`.share a[aria-label="${l}"][target=_blank]`)));
  S.cart = []; save();

  /* Historias de los sprints 2 y 3 en el prototipo */
  /* HU17: filtros por talla y rango de precio */
  await ir('#/catalogo?tipo=Vestidos&min=15000&max=20000');
  const enRango = $$('.prices b').map(b => Number(b.textContent.replace(/\D/g, '')));
  ok('Filtro por rango de precio (desde y hasta)', enRango.length > 0 && enRango.every(x => x >= 15000 && x <= 20000));
  const conM = filtrar(new URLSearchParams('tipo=Vestidos&talla=M'));
  await ir('#/catalogo?tipo=Vestidos&talla=M');
  ok('Filtro por talla muestra solo productos con esa talla disponible', conM.every(p => stockDe(p, 'M') > 0) && $$('.pcard').length === conM.length);
  await ir('#/catalogo?min=20000&max=10000');
  ok('Sin resultados muestra un mensaje y el botón para limpiar filtros', txt().includes('No encontramos') && $$('.empty a').some(a => a.textContent === 'Limpiar filtros'));

  /* HU13: sugerencias */
  S.admin = false; S.session = 'ana@prueba'; save();
  await ir('#/cuenta');
  $('input[data-pref="Faldas"]').click(); await espera(80);
  ok('La clienta guarda sus preferencias', S.users.find(u => u.email === 'ana@prueba').prefs.includes('Faldas'));
  await ir('#/inicio');
  const sug = sugeridos();
  ok('La portada muestra sugerencias según preferencias y compras', txt().includes('Sugeridos para ti') && sug.some(p => p.tipo === 'Faldas'));
  ok('Las sugerencias no incluyen productos agotados', sug.length > 0 && sug.every(p => stockTotal(p) > 0));
  const fal = sug.find(p => p.tipo === 'Faldas');
  sizesOf(fal).forEach(t => cambiarStock(fal.id, t, 0));
  ok('Si un producto sugerido se agota, deja de aparecer', !sugeridos().some(p => p.id === fal.id));
  sizesOf(fal).forEach(t => cambiarStock(fal.id, t, 5));
  S.session = null; save(); await ir('#/catalogo'); await ir('#/inicio');
  ok('Sin compras ni preferencias se ven los destacados', !txt().includes('Sugeridos para ti') && txt().includes('Productos destacados'));
  S.session = 'ana@prueba'; save();

  /* HU18: varias direcciones */
  await ir('#/cuenta');
  await enviar($('#fDir'), {nombre: 'Trabajo', dir: 'Av. Apoquindo 3000', comuna: 'Las Condes'});
  await enviar($('#fDir'), {nombre: 'Casa playa', dir: 'Av. Perú 500', comuna: 'Viña del Mar'});
  const dirsAna = S.users.find(u => u.email === 'ana@prueba').dirs;
  ok('La clienta guarda varias direcciones con nombre', dirsAna.length === 2 && dirsAna[0].nombre === 'Trabajo');
  S.cart = []; addCart(2, 'S', 1); datos = {}; save();
  await ir('#/checkout');
  const selD = $('#selDir'); selD.value = String(dirsAna[1].id); selD.dispatchEvent(new Event('change', {bubbles: true})); await espera(120);
  ok('Al elegir una dirección guardada el despacho se recalcula según su comuna', $('#fDatos input[name=comuna]').value === 'Viña del Mar' && totales(false).envio === COSTO_REGIONES);
  await enviar($('#fDatos'), {nombre: 'Ana Pérez', tel: '+56 9 8765 4321'});
  await pagarYAprobar();
  const conDir = S.orders[0];
  await ir('#/cuenta');
  $(`[data-act=dirEditar][data-d="${dirsAna[1].id}"]`).click(); await espera(80);
  await enviar($('#fDir'), {nombre: 'Casa playa', dir: 'Av. Libertad 100', comuna: 'Viña del Mar'});
  $(`[data-act=dirBorrar][data-d="${dirsAna[0].id}"]`).click(); await espera(80);
  ok('Editar o eliminar direcciones no cambia los pedidos anteriores', S.users.find(u => u.email === 'ana@prueba').dirs.length === 1 && S.orders.find(o => o.id === conDir.id).datos.dir === 'Av. Perú 500');

  /* HU20: compras a proveedores */
  S.admin = true; save(); await irTab('compras');
  const st9 = stockDe(prodById(9), 'M');
  await enviar($('#fLinea'), {prod: '9', talla: 'M', cant: '12', costo: '5000'});
  await enviar($('#fLinea'), {prod: '51', talla: 'M', cant: '3', costo: '2000'});
  ok('La línea de compra valida la talla del producto', $('#errLinea').textContent.includes('talla única'));
  await enviar($('#fLinea'), {prod: '51', talla: 'Única', cant: '3', costo: '2000'});
  await enviar($('#fCompra'), {proveedor: 'Guangzhou Textile Co.', doc: 'OC-001', fecha: hoy, llegada: hoy});
  const oc = S.compras.find(c => c.doc === 'OC-001');
  ok('La compra se guarda "En tránsito" con proveedor, productos, costos y llegada', oc && oc.estado === 'En tránsito' && oc.lineas.length === 2 && oc.total === 66000 && oc.llegada === hoy);
  ok('Registrar la compra no aumenta el stock', stockDe(prodById(9), 'M') === st9);
  await enviar($('#fLinea'), {prod: '9', talla: 'S', cant: '1', costo: '5000'});
  await enviar($('#fCompra'), {proveedor: 'Otro', doc: 'oc-001', fecha: hoy, llegada: hoy});
  ok('Un documento repetido se avisa como duplicado', $('#errCompra').textContent.includes('duplicado') && S.compras.length === 1);
  compraLineas = [];
  await irTab('inventario');
  $('[data-act=recibir][data-doc="OC-001"]').click(); await espera(120);
  ok('Bodega registra la recepción y recién ahí sube el stock', stockDe(prodById(9), 'M') === st9 + 12 && S.compras[0].estado === 'Recibida' && S.movs.some(m => m.motivo.includes('Recepción de compra OC-001')));
  rango = {desde: '', hasta: ''}; await irTab('reportes');
  ok('El resumen de compras incluye las compras registradas', txt().includes('OC-001') && datosRango().totalCompras >= 66000);

  /* HU22: información institucional */
  await irTab('contenidos');
  await enviar($('#fContenidos'), {...S.contenidos, eventos: 'Desfile de primavera el 15 de septiembre en Providencia.'});
  await ir('#/ayuda?t=nosotros');
  ok('"Quiénes somos" muestra empresa, servicios, contacto, eventos y descuentos', ['La empresa', 'Servicios', 'Contacto', 'Eventos', 'Descuentos'].every(t => txt().includes(t)));
  ok('El dueño edita el contenido y se publica sin tocar código', txt().includes('Desfile de primavera'));
  await ir('#/catalogo?q=desfile');
  ok('El buscador encuentra el contenido institucional', !!$('#app a[href="#/ayuda?t=nosotros"]') && txt().includes('Quiénes somos'));

  /* MJ01: guía de estilo */
  await ir('#/estilo');
  ok('Guía de estilo con colores, tipografía, botones y tarjeta de producto', $$('.swatch').length >= 6 && txt().includes('Tipografía') && $$('#app .pcard').length >= 2 && $$('#app .pcard').every(c => c.getBoundingClientRect().width >= 150));

  /* HU15: accesibilidad */
  const fallasA11y = [];
  const auditar = r => {
    $$('#app img').forEach(i => { if (!i.hasAttribute('alt')) fallasA11y.push(r + ': imagen sin alt'); });
    $$('#app input:not([type=hidden]), #app select, #app textarea').forEach(el => {
      if (!(el.closest('label') || el.getAttribute('aria-label') || (el.id && document.querySelector(`label[for="${el.id}"]`)))) fallasA11y.push(r + ': campo sin etiqueta ' + (el.name || el.id));
    });
    $$('#app button, #app a[href]').forEach(el => {
      const nombre = el.textContent.trim() || el.getAttribute('aria-label') || [...el.querySelectorAll('img[alt]')].map(i => i.alt).join('').trim();
      if (!nombre) fallasA11y.push(r + ': control sin nombre ' + el.outerHTML.slice(0, 90));
    });
  };
  S.cart = []; addCart(3, 'M', 1) || addCart(3, 'S', 1); save();
  for (const r of ['#/inicio', '#/catalogo', '#/producto?id=1', '#/carrito', '#/checkout', '#/cuenta', '#/contacto', '#/correos', '#/ayuda?t=accesibilidad', '#/estilo', '#/favoritos']) { await ir(r); auditar(r); }
  for (const t of ['resumen', 'productos', 'inventario', 'compras', 'pedidos', 'salidas', 'despachos', 'reportes', 'contenidos', 'mensajes', 'banners', 'ajustes']) { await irTab(t); auditar('panel ' + t); }
  S.session = null; save();
  for (const r of ['#/login', '#/registro', '#/recuperar', '#/activar']) { await ir(r); auditar(r); }
  S.session = 'ana@prueba'; S.cart = []; save();
  ok('Accesibilidad: imágenes con texto alternativo, campos con etiqueta y botones con nombre en todas las pantallas', !fallasA11y.length, fallasA11y.slice(0, 6).join(' | '));
  ok('Hay un enlace "Saltar al contenido" y el idioma de la página es español', document.documentElement.lang === 'es' && (await ir('#/inicio'), !!$('[data-act=saltar]')));
  await ir('#/ayuda?t=accesibilidad');
  ok('La página de accesibilidad informa el cumplimiento de WCAG 2.0 AA', txt().includes('WCAG 2.0') && txt().includes('4,5 a 1'));
  S.admin = false; S.cart = []; save();

  /* 21. Prueba caótica: 400 acciones al azar */
  const antesErr = errores.length;
  const rnd = n => Math.floor(Math.random() * n);
  const rutas = ['#/inicio', '#/catalogo', '#/carrito', '#/favoritos', '#/checkout', '#/cuenta', '#/contacto', '#/ayuda?t=faq',
                 '#/producto?id=' + (1 + rnd(70)), '#/catalogo?tipo=Vestidos', '#/catalogo?oferta=1', '#/login', '#/registro'];
  for (let i = 0; i < 400; i++) {
    const tipo = rnd(10);
    if (tipo < 2) { location.hash = rutas[rnd(rutas.length)]; render(); continue; }
    if (tipo === 2) {          /* escribir algo raro en un campo y enviar el formulario */
      const forms = $$('form').filter(f => !['fAdminLogin'].includes(f.id));
      const f = forms[rnd(forms.length)];
      if (f) { $$('input,textarea', f).forEach(() => {}); [...f.querySelectorAll('input:not([type=radio]):not([type=checkbox]):not([type=hidden]),textarea')].forEach(el => { el.value = ['', 'a', '<script>x</script>', '9'.repeat(30), 'ñandú@chile', '  '][rnd(6)]; }); try { f.requestSubmit(); } catch(e){} }
      continue;
    }
    const clicables = $$('[data-act], #app a[href^="#/"]').filter(el => !el.closest('[target]') && el.dataset.act !== 'adRestaurar' && el.offsetParent !== null);
    const el = clicables[rnd(clicables.length)];
    if (!el) continue;
    if (el.tagName === 'A') { location.hash = el.getAttribute('href'); render(); }
    else el.click();
  }
  await espera(200);
  ok('Prueba caótica: sin errores de JavaScript', errores.length === antesErr, errores.slice(antesErr).join(' | '));
  ok('Prueba caótica: la página sigue funcionando', document.getElementById('app').innerHTML.length > 200);
  ok('Prueba caótica: el carrito sigue siendo válido', S.cart.every(i => prodById(i.id) && i.qty >= 1 && i.qty <= MAXQ && sizeOk(prodById(i.id), i.size) && i.qty <= stockDe(prodById(i.id), i.size)));
  ok('Prueba caótica: favoritos sin repetidos', new Set(S.fav).size === S.fav.length);
  cerrarFoto();

  /* 22. Sin errores de JavaScript durante todas las pruebas */
  ok('Sin errores de JavaScript', errores.length === 0, errores.join(' | '));

  /* Resumen */
  const fallas = resultados.filter(r => !r.ok);
  console.table(resultados.map(r => ({prueba: r.nombre, resultado: r.ok ? 'OK' : 'FALLA', detalle: r.detalle})));
  console.log(`%c${resultados.length - fallas.length} de ${resultados.length} pruebas OK`, `font-size:16px;color:${fallas.length ? 'red' : 'green'}`);
  localStorage.removeItem(KEY);
  window.__resultadoPruebas = {total: resultados.length, ok: resultados.length - fallas.length, fallas};
  return window.__resultadoPruebas;
})().catch(e => {
  window.__errorPrueba = `Se detuvo después de "${window.__ultimaPrueba}": ${e && e.message}`;
  console.error(window.__errorPrueba, e);
});
