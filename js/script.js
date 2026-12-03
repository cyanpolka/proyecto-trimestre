// ============================================================================
// CONTROL DE NAVEGACIÓN Y MENÚ LATERAL: js/script.js
// Coordina el cambio de secciones, el cierre de menús en móvil y la apertura
// inicial en secDashboard sin colisionar con js/inventario/inventario.js.
// ============================================================================

const barraLateral = document.getElementById('barraLateral');
const overlayLateral = document.getElementById('overlayLateral');
const btnAbrirMenuLateral = document.getElementById('btnAbrirMenuLateral');
const btnCerrarMenuLateral = document.getElementById('btnCerrarMenuLateral');
const tituloPantallaActual = document.getElementById('tituloPantallaActual');

const botonesPestana = document.querySelectorAll('.btn-pestana');
const secciones = document.querySelectorAll('.seccion');

/**
 * Abre el menú lateral y muestra el fondo oscurecido.
 */
function abrirMenuLateral() {
  if (!barraLateral || !overlayLateral) return;
  barraLateral.classList.add('abierta');
  overlayLateral.classList.add('visible');
}

/**
 * Cierra el menú lateral y oculta el fondo oscurecido.
 */
function cerrarMenuLateral() {
  if (!barraLateral || !overlayLateral) return;
  barraLateral.classList.remove('abierta');
  overlayLateral.classList.remove('visible');
}

/**
 * Activa una sección principal del panel y actualiza el título superior.
 * Acepta segundo parámetro como objeto { titulo, abrirCrear, botonActivo } o string.
 * @param {string} idSeccion
 * @param {string|Object} [tituloOrOpciones='']
 * @param {Object} [opcionesExtra={}]
 */
function activarSeccion(idSeccion, tituloOrOpciones = '', opcionesExtra = {}) {
  const destinoId = idSeccion || 'secDashboard';

  let tituloTexto = '';
  let opciones = { ...opcionesExtra };

  if (typeof tituloOrOpciones === 'string') {
    tituloTexto = tituloOrOpciones;
  } else if (tituloOrOpciones && typeof tituloOrOpciones === 'object') {
    opciones = { ...tituloOrOpciones, ...opcionesExtra };
    tituloTexto = opciones.titulo || '';
  }

  secciones.forEach(function (sec) {
    sec.classList.toggle('activa', sec.id === destinoId);
  });

  botonesPestana.forEach(function (btn) {
    const mismoId = btn.dataset.seccion === destinoId;
    if (destinoId === 'secOrdenes' && typeof opciones.abrirCrear === 'boolean') {
      const btnAbreCrear = btn.dataset.abrirCrear === 'true';
      btn.classList.toggle('activa', mismoId && btnAbreCrear === opciones.abrirCrear);
    } else {
      btn.classList.toggle('activa', mismoId);
    }
  });

  if (tituloPantallaActual) {
    if (tituloTexto) {
      tituloPantallaActual.textContent = tituloTexto;
      document.title = `${tituloTexto} — NexStock`;
    } else {
      const btnActivo = Array.from(botonesPestana).find(b => b.dataset.seccion === destinoId);
      const tituloFinal = btnActivo?.dataset.titulo || '📊 Dashboard';
      tituloPantallaActual.textContent = tituloFinal;
      document.title = `${tituloFinal} — NexStock`;
    }
  }

  if (destinoId === 'secDashboard' && typeof window.refrescarModuloDashboard === 'function') {
    window.refrescarModuloDashboard();
  } else if (destinoId === 'secOrdenes' && typeof window.refrescarModuloOrdenes === 'function') {
    window.refrescarModuloOrdenes();
    if ((opciones.abrirCrear || opciones.abrirCrearOrden) && typeof alternarPanelCrearOrden === 'function') {
      alternarPanelCrearOrden(true);
    }
  } else if (destinoId === 'secClientes' && typeof window.refrescarModuloClientes === 'function') {
    window.refrescarModuloClientes();
  } else if (destinoId === 'secInventario') {
    if (typeof window.mostrarSubvistaInventario === 'function' && opciones.subvista) {
      window.mostrarSubvistaInventario(opciones.subvista, Boolean(opciones.enfocarRegistro));
    }
    if (typeof window.renderizarTablaStockInventario === 'function') {
      window.renderizarTablaStockInventario();
    }
    if (typeof window.refrescarModuloProveedores === 'function') {
      window.refrescarModuloProveedores();
    }
  } else if (destinoId === 'secAdministradores' && typeof window.refrescarModuloAdmin === 'function') {
    window.refrescarModuloAdmin();
  }

  cerrarMenuLateral();
}

if (btnAbrirMenuLateral) {
  btnAbrirMenuLateral.addEventListener('click', abrirMenuLateral);
}
if (btnCerrarMenuLateral) {
  btnCerrarMenuLateral.addEventListener('click', cerrarMenuLateral);
}
if (overlayLateral) {
  overlayLateral.addEventListener('click', cerrarMenuLateral);
}

botonesPestana.forEach(function (btn) {
  btn.addEventListener('click', function () {
    const idSec = btn.dataset.seccion;
    const titulo = btn.dataset.titulo || '';
    const abrirCrear = btn.dataset.abrirCrear === 'true';
    activarSeccion(idSec, { titulo, abrirCrear });
  });
});

window.activarSeccion = activarSeccion;
window.abrirMenuLateral = abrirMenuLateral;
window.cerrarMenuLateral = cerrarMenuLateral;

activarSeccion('secDashboard', '📊 Dashboard');