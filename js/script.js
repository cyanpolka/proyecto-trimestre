// ============================================================================
// NAVEGACIÓN GENERAL, MENÚ LATERAL Y CONTROL DE VENTANAS PERMITIDAS: js/script.js
// ============================================================================

const btnAbrirMenuLateral = document.getElementById('btnAbrirMenuLateral');
const btnCerrarMenuLateral = document.getElementById('btnCerrarMenuLateral');
const barraLateral = document.getElementById('barraLateral');
const overlayLateral = document.getElementById('overlayLateral');
const tituloPantallaActual = document.getElementById('tituloPantallaActual');
const botonesPestana = document.querySelectorAll('.btn-pestana');
const secciones = document.querySelectorAll('.seccion');

const MAPA_VISTAS_SECCION = [
  { clave: 'secDashboard', seccion: 'secDashboard', abrirCrear: false, titulo: '📊 Dashboard' },
  { clave: 'secOrdenes', seccion: 'secOrdenes', abrirCrear: false, titulo: '🧾 Historial de Órdenes' },
  { clave: 'crearOrden', seccion: 'secOrdenes', abrirCrear: true, titulo: '➕ Crear Órdenes' },
  { clave: 'secClientes', seccion: 'secClientes', abrirCrear: false, titulo: '👥 Clientes Registrados' },
  { clave: 'secInventario', seccion: 'secInventario', abrirCrear: false, titulo: '📦 Inventario' },
  { clave: 'secDomiciliarios', seccion: 'secDomiciliarios', abrirCrear: false, titulo: '🛵 Registrar Domiciliario' },
  { clave: 'secAdministradores', seccion: 'secAdministradores', abrirCrear: false, titulo: '🛡️ Administradores' }
];

function obtenerClaveVistaDeBoton(boton) {
  const sec = boton.getAttribute('data-seccion');
  const abrirCrear = boton.getAttribute('data-abrir-crear') === 'true';
  if (sec === 'secOrdenes' && abrirCrear) return 'crearOrden';
  return sec;
}

function aplicarPermisosVentanasUI() {
  const validarPermiso = typeof window.tienePermisoVista === 'function'
    ? window.tienePermisoVista
    : () => true;

  botonesPestana.forEach(function (boton) {
    const claveVista = obtenerClaveVistaDeBoton(boton);
    const permitido = !claveVista || validarPermiso(claveVista);
    boton.style.display = permitido ? '' : 'none';
    boton.disabled = !permitido;
  });

  const grupoInv = document.querySelector('.grupo-menu-inventario');
  if (grupoInv) {
    const puedeInv = validarPermiso('secInventario');
    grupoInv.style.display = puedeInv ? '' : 'none';
    if (!puedeInv && typeof window.alternarSubmenuInventario === 'function') {
      window.alternarSubmenuInventario(false);
    }
  }
}

function irAPrimeraVistaPermitida() {
  const validarPermiso = typeof window.tienePermisoVista === 'function'
    ? window.tienePermisoVista
    : () => true;

  const primera = MAPA_VISTAS_SECCION.find(v => validarPermiso(v.clave)) || MAPA_VISTAS_SECCION[0];

  if (primera.clave === 'crearOrden' && typeof alternarPanelCrearOrden === 'function') {
    activarSeccion('secOrdenes', { titulo: primera.titulo });
    alternarPanelCrearOrden(true);
    return;
  }

  activarSeccion(primera.seccion, { titulo: primera.titulo });
}

function abrirMenuLateral() {
  if (!barraLateral || !overlayLateral) return;
  barraLateral.classList.add('abierta');
  overlayLateral.classList.add('visible');
  document.body.classList.add('sin-scroll');
}

function cerrarMenuLateral() {
  if (!barraLateral || !overlayLateral) return;
  barraLateral.classList.remove('abierta');
  overlayLateral.classList.remove('visible');
  const modalOrdenAbierto = document.getElementById('modalCrearOrden')?.classList.contains('abierta');
  if (!modalOrdenAbierto) {
    document.body.classList.remove('sin-scroll');
  }
}

function activarSeccion(idSeccion, opciones = {}) {
  const validarPermiso = typeof window.tienePermisoVista === 'function'
    ? window.tienePermisoVista
    : () => true;

  const claveSolicitada = opciones.claveVista || idSeccion;
  if (!validarPermiso(claveSolicitada)) {
    irAPrimeraVistaPermitida();
    return;
  }

  secciones.forEach(sec => {
    sec.classList.toggle('activa', sec.id === idSeccion);
  });

  botonesPestana.forEach(btn => {
    const coincideSeccion = btn.getAttribute('data-seccion') === idSeccion;
    const btnAbreCrear = btn.getAttribute('data-abrir-crear') === 'true';
    const coincideCrear = opciones.esCrearOrden ? btnAbreCrear : !btnAbreCrear;
    btn.classList.toggle('activa', coincideSeccion && coincideCrear);
  });

  if (tituloPantallaActual && opciones.titulo) {
    tituloPantallaActual.textContent = opciones.titulo;
    document.title = `${opciones.titulo} — NexStock`;
  }

  if (idSeccion === 'secDashboard' && typeof window.refrescarModuloDashboard === 'function') {
    window.refrescarModuloDashboard();
  } else if (idSeccion === 'secOrdenes' && typeof window.refrescarModuloOrdenes === 'function') {
    window.refrescarModuloOrdenes();
  } else if (idSeccion === 'secClientes' && typeof window.refrescarModuloClientes === 'function') {
    window.refrescarModuloClientes();
  } else if (idSeccion === 'secInventario') {
    if (typeof window.mostrarSubvistaInventario === 'function') {
      window.mostrarSubvistaInventario('productos', false);
    }
    if (typeof window.renderizarTablaStockInventario === 'function') {
      window.renderizarTablaStockInventario();
    }
  } else if (idSeccion === 'secAdministradores' && typeof window.refrescarModuloAdmin === 'function') {
    window.refrescarModuloAdmin();
  }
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

botonesPestana.forEach(btn => {
  btn.addEventListener('click', function () {
    const claveVista = obtenerClaveVistaDeBoton(btn);
    if (typeof window.tienePermisoVista === 'function' && !window.tienePermisoVista(claveVista)) {
      alert('No tienes permiso para acceder a esta ventana.');
      irAPrimeraVistaPermitida();
      return;
    }

    const idSeccion = btn.getAttribute('data-seccion');
    const titulo = btn.getAttribute('data-titulo') || 'NexStock';
    const debeAbrirCrear = btn.getAttribute('data-abrir-crear') === 'true';

    if (debeAbrirCrear) {
      activarSeccion('secOrdenes', { titulo, esCrearOrden: true, claveVista: 'crearOrden' });
      if (typeof alternarPanelCrearOrden === 'function') {
        alternarPanelCrearOrden(true);
      }
    } else {
      activarSeccion(idSeccion, { titulo, esCrearOrden: false, claveVista });
    }

    cerrarMenuLateral();
  });
});

function leerImagenComoDataURL(inputFile, imgPreview, callback) {
  const archivo = inputFile?.files && inputFile.files[0];
  if (!archivo) {
    if (callback) callback('');
    return;
  }

  const lector = new FileReader();
  lector.onload = function (e) {
    const resultado = e.target?.result || '';
    if (imgPreview) {
      imgPreview.src = resultado;
      imgPreview.style.display = 'block';
    }
    if (callback) callback(resultado);
  };
  lector.readAsDataURL(archivo);
}

window.activarSeccion = activarSeccion;
window.abrirMenuLateral = abrirMenuLateral;
window.cerrarMenuLateral = cerrarMenuLateral;
window.aplicarPermisosVentanasUI = aplicarPermisosVentanasUI;
window.irAPrimeraVistaPermitida = irAPrimeraVistaPermitida;

aplicarPermisosVentanasUI();