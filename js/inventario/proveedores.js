// ============================================================================
// MÓDULO DE PROVEEDORES, ÓRDENES DE COMPRA Y CUENTAS POR PAGAR
// Archivo: js/inventario/proveedores.js
// ============================================================================

const CLAVE_PROVEEDORES = 'nexstock_proveedores';
const CLAVE_ORDENES_COMPRA = 'nexstock_ordenes_compra';
const CLAVE_INVENTARIO_PROVEEDORES = 'nexstock_inventario_proveedores';
const CLAVE_TASA_MANUAL_PROV = 'app_tasa_cambio';

let proveedores = JSON.parse(localStorage.getItem(CLAVE_PROVEEDORES)) || [];
let ordenesCompra = JSON.parse(localStorage.getItem(CLAVE_ORDENES_COMPRA)) || [];
let inventarioProveedores = JSON.parse(localStorage.getItem(CLAVE_INVENTARIO_PROVEEDORES)) || [];
let itemsOcActual = [];
let cuentasTemporalesFicha = [];

window.proveedores = proveedores;
window.ordenesCompra = ordenesCompra;
window.inventarioProveedores = inventarioProveedores;

const inputTasaManualProv = document.getElementById('tasaCambioManualProv');
const btnGuardarTasaManualProv = document.getElementById('btnGuardarTasaManualProv');
const estadoTasaManualProv = document.getElementById('estadoTasaManualProv');

const tabsProveedores = document.querySelectorAll('.tab-prov-btn');
const panelesTabProv = document.querySelectorAll('.panel-tab-prov');

const btnNuevoProveedor = document.getElementById('btnNuevoProveedor');
const btnExportarProveedoresJSON = document.getElementById('btnExportarProveedoresJSON');
const btnImportarProveedoresJSON = document.getElementById('btnImportarProveedoresJSON');
const inputImportarProveedoresJSON = document.getElementById('inputImportarProveedoresJSON');

const inputBuscarProveedorLista = document.getElementById('buscarProveedorLista');
const tablaProveedores = document.getElementById('tablaProveedores');

const modalFichaProveedor = document.getElementById('modalFichaProveedor');
const formFichaProveedor = document.getElementById('formFichaProveedor');
const tituloModalFichaProv = document.getElementById('tituloModalFichaProv');
const badgeModoFichaProv = document.getElementById('badgeModoFichaProv');
const inputProvEditandoId = document.getElementById('provEditandoId');
const btnCerrarModalFichaProv = document.getElementById('btnCerrarModalFichaProv');
const pestanasFichaBtn = document.querySelectorAll('.pestana-ficha-btn');
const panelesFichaProv = document.querySelectorAll('.panel-ficha-prov');
const btnAgregarCuentaProv = document.getElementById('btnAgregarCuentaProv');
const listaCuentasProveedor = document.getElementById('listaCuentasProveedor');

const btnAbrirBuscarProveedor = document.getElementById('btnAbrirBuscarProveedor');
const modalBuscarProveedor = document.getElementById('modalBuscarProveedor');
const btnCerrarModalBuscarProv = document.getElementById('btnCerrarModalBuscarProv');
const inputBuscarProveedorModal = document.getElementById('inputBuscarProveedorModal');
const listaResultadosBuscarProv = document.getElementById('listaResultadosBuscarProv');
const btnLimpiarSeleccionProv = document.getElementById('btnLimpiarSeleccionProv');

const pestanasOc = document.querySelectorAll('.pestana-oc');
const contenidosVistaOc = document.querySelectorAll('.contenido-vista-oc');
const contadorOcPendientes = document.getElementById('contadorOcPendientes');
const contadorOcRecepcion = document.getElementById('contadorOcRecepcion');

const formOrdenCompraProv = document.getElementById('formOrdenCompraProv');
const ocProveedorId = document.getElementById('ocProveedorId');
const ocProveedorSeleccionadoTexto = document.getElementById('ocProveedorSeleccionadoTexto');
const btnAbrirModalProveedorOC = document.getElementById('btnAbrirModalProveedorOC');
const ocBuscarProveedorInput = document.getElementById('ocBuscarProveedorInput');
const listaResultadosProveedorOC = document.getElementById('listaResultadosProveedorOC');
const textoProveedorElegidoOC = document.getElementById('textoProveedorElegidoOC');

const modalSeleccionarProveedorOC = document.getElementById('modalSeleccionarProveedorOC');
const btnCerrarModalProveedorOC = document.getElementById('btnCerrarModalProveedorOC');
const btnCancelarModalProveedorOC = document.getElementById('btnCancelarModalProveedorOC');
const inputBuscarProveedorOCModal = document.getElementById('inputBuscarProveedorOCModal');
const listaResultadosProveedorOCModal = document.getElementById('listaResultadosProveedorOCModal');

const ocMoneda = document.getElementById('ocMoneda');
const ocCondicionPago = document.getElementById('ocCondicionPago');
const ocItemCodigo = document.getElementById('ocItemCodigo');
const ocItemNombre = document.getElementById('ocItemNombre');
const ocItemCantidad = document.getElementById('ocItemCantidad');
const ocItemCosto = document.getElementById('ocItemCosto');
const btnAgregarItemOC = document.getElementById('btnAgregarItemOC');
const tablaItemsOCActual = document.getElementById('tablaItemsOCActual');
const ocTotalEstimadoTexto = document.getElementById('ocTotalEstimadoTexto');
const ocNota = document.getElementById('ocNota');

const tablaOcPendientes = document.getElementById('tablaOcPendientes');
const tablaOcRecepcion = document.getElementById('tablaOcRecepcion');
const inputBuscarInventarioActualProv = document.getElementById('buscarInventarioActualProv');
const tablaInventarioProveedores = document.getElementById('tablaInventarioProveedores');
const tablaCuentasPorPagar = document.getElementById('tablaCuentasPorPagar');

/**
 * Persiste proveedores, órdenes de compra e inventario recibido de proveedores en localStorage.
 */
function guardarDatosProveedores() {
  localStorage.setItem(CLAVE_PROVEEDORES, JSON.stringify(proveedores));
  localStorage.setItem(CLAVE_ORDENES_COMPRA, JSON.stringify(ordenesCompra));
  localStorage.setItem(CLAVE_INVENTARIO_PROVEEDORES, JSON.stringify(inventarioProveedores));
  window.proveedores = proveedores;
  window.ordenesCompra = ordenesCompra;
  window.inventarioProveedores = inventarioProveedores;
}

/**
 * Lee la tasa manual guardada en localStorage o devuelve 45.00 por defecto.
 * @returns {number}
 */
function obtenerTasaManualProveedores() {
  const raw = localStorage.getItem(CLAVE_TASA_MANUAL_PROV);
  const num = Number(String(raw ?? '').replace(',', '.').trim());
  return Number.isFinite(num) && num > 0 ? num : 45.0;
}

/**
 * Sincroniza el campo de tasa manual del módulo de proveedores.
 */
function sincronizarTasaManualProveedores() {
  const tasa = obtenerTasaManualProveedores();
  if (inputTasaManualProv && document.activeElement !== inputTasaManualProv) {
    inputTasaManualProv.value = tasa.toFixed(2);
  }
}

if (btnGuardarTasaManualProv) {
  btnGuardarTasaManualProv.addEventListener('click', function () {
    const valor = Number(String(inputTasaManualProv?.value || '').replace(',', '.').trim());
    if (!Number.isFinite(valor) || valor <= 0) {
      alert('Ingresa una tasa manual válida mayor a 0.');
      return;
    }
    localStorage.setItem(CLAVE_TASA_MANUAL_PROV, valor.toFixed(2));
    if (inputTasaManualProv) inputTasaManualProv.value = valor.toFixed(2);
    if (estadoTasaManualProv) {
      estadoTasaManualProv.textContent = `Tasa guardada: ${valor.toFixed(2)} Bs/$`;
    }
    if (typeof window.refrescarModuloDashboard === 'function') {
      window.refrescarModuloDashboard();
    }
    renderizarTodoProveedores();
  });
}

/**
 * Cambia entre las 4 pestañas principales de Proveedores.
 * @param {string} tabId
 */
function cambiarTabPrincipalProveedores(tabId) {
  tabsProveedores.forEach(btn => btn.classList.toggle('activa', btn.getAttribute('data-tab-prov') === tabId));
  panelesTabProv.forEach(panel => panel.classList.toggle('activa', panel.id === tabId));
}

tabsProveedores.forEach(function (btn) {
  btn.addEventListener('click', function () {
    cambiarTabPrincipalProveedores(btn.getAttribute('data-tab-prov'));
  });
});

/**
 * Cambia entre las 3 vistas internas de Órdenes de Compra (Crear / Pendientes / Recepción).
 * @param {string} vistaId
 */
function cambiarVistaInternaOC(vistaId) {
  pestanasOc.forEach(btn => btn.classList.toggle('activa', btn.getAttribute('data-vista-oc') === vistaId));
  contenidosVistaOc.forEach(vista => vista.classList.toggle('activa', vista.id === vistaId));
}

pestanasOc.forEach(function (btn) {
  btn.addEventListener('click', function () {
    cambiarVistaInternaOC(btn.getAttribute('data-vista-oc'));
  });
});

/**
 * Cambia entre las pestañas internas del modal de ficha de proveedor.
 * @param {string} fichaId
 */
function cambiarPestanaFichaProveedor(fichaId) {
  pestanasFichaBtn.forEach(btn => btn.classList.toggle('activa', btn.getAttribute('data-ficha-tab') === fichaId));
  panelesFichaProv.forEach(panel => {
    panel.style.display = panel.id === fichaId ? 'block' : 'none';
  });
}

pestanasFichaBtn.forEach(function (btn) {
  btn.addEventListener('click', function () {
    cambiarPestanaFichaProveedor(btn.getAttribute('data-ficha-tab'));
  });
});

/**
 * Renderiza la lista de cuentas bancarias o billeteras temporales dentro del modal de proveedor.
 */
function renderizarCuentasEnFicha() {
  if (!listaCuentasProveedor) return;
  listaCuentasProveedor.innerHTML = '';

  if (cuentasTemporalesFicha.length === 0) {
    listaCuentasProveedor.innerHTML = '<p class="texto-vacio-oc-prov">No hay cuentas bancarias o billeteras registradas.</p>';
    return;
  }

  cuentasTemporalesFicha.forEach(function (cta, idx) {
    const item = document.createElement('div');
    item.className = 'item-cuenta-prov';
    item.innerHTML = `
      <div>
        <strong>${cta.banco}</strong><br>
        <small>${cta.numero}</small>
      </div>
    `;
    const btnQuitar = document.createElement('button');
    btnQuitar.type = 'button';
    btnQuitar.className = 'btn-eliminar';
    btnQuitar.textContent = '✖';
    btnQuitar.addEventListener('click', function () {
      cuentasTemporalesFicha.splice(idx, 1);
      renderizarCuentasEnFicha();
    });
    item.appendChild(btnQuitar);
    listaCuentasProveedor.appendChild(item);
  });
}

if (btnAgregarCuentaProv) {
  btnAgregarCuentaProv.addEventListener('click', function () {
    const banco = String(document.getElementById('provBancoNombre')?.value || '').trim();
    const numero = String(document.getElementById('provBancoNumero')?.value || '').trim();
    if (!banco || !numero) {
      alert('Completa el banco/billetera y el número de cuenta o identificador.');
      return;
    }
    cuentasTemporalesFicha.push({ banco, numero });
    document.getElementById('provBancoNombre').value = '';
    document.getElementById('provBancoNumero').value = '';
    renderizarCuentasEnFicha();
  });
}

/**
 * Abre el modal para crear un nuevo proveedor o editar uno existente.
 * @param {Object|null} proveedorAEditar
 */
function abrirModalFichaProveedor(proveedorAEditar) {
  if (!modalFichaProveedor) return;
  formFichaProveedor.reset();
  cambiarPestanaFichaProveedor('fichaDatos');

  if (proveedorAEditar) {
    inputProvEditandoId.value = proveedorAEditar.id;
    tituloModalFichaProv.textContent = `Editar Proveedor: ${proveedorAEditar.nombre}`;
    badgeModoFichaProv.textContent = 'Editando';
    document.getElementById('provNombre').value = proveedorAEditar.nombre || '';
    document.getElementById('provRif').value = proveedorAEditar.rif || '';
    document.getElementById('provCategoria').value = proveedorAEditar.categoria || '';
    document.getElementById('provEstado').value = proveedorAEditar.estado || 'Activo';
    document.getElementById('provTelefono').value = proveedorAEditar.telefono || '';
    document.getElementById('provCorreo').value = proveedorAEditar.correo || '';
    document.getElementById('provDireccion').value = proveedorAEditar.direccion || '';
    document.getElementById('provCondicionPago').value = proveedorAEditar.condicionPago || '';
    cuentasTemporalesFicha = Array.isArray(proveedorAEditar.cuentas)
      ? proveedorAEditar.cuentas.map(c => ({ ...c }))
      : [];
  } else {
    inputProvEditandoId.value = '';
    tituloModalFichaProv.textContent = 'Nuevo Proveedor';
    badgeModoFichaProv.textContent = 'Nuevo';
    document.getElementById('provEstado').value = 'Activo';
    cuentasTemporalesFicha = [];
  }

  renderizarCuentasEnFicha();
  if (typeof modalFichaProveedor.showModal === 'function') {
    modalFichaProveedor.showModal();
  } else {
    modalFichaProveedor.setAttribute('open', '');
  }
}

/**
 * Cierra el modal de ficha de proveedor.
 */
function cerrarModalFichaProveedor() {
  if (!modalFichaProveedor) return;
  if (typeof modalFichaProveedor.close === 'function') {
    modalFichaProveedor.close();
  } else {
    modalFichaProveedor.removeAttribute('open');
  }
}

if (btnNuevoProveedor) {
  btnNuevoProveedor.addEventListener('click', function () {
    abrirModalFichaProveedor(null);
  });
}

if (btnCerrarModalFichaProv) {
  btnCerrarModalFichaProv.addEventListener('click', cerrarModalFichaProveedor);
}

if (formFichaProveedor) {
  formFichaProveedor.addEventListener('submit', function (evento) {
    evento.preventDefault();

    const nombre = String(document.getElementById('provNombre')?.value || '').trim();
    const rif = String(document.getElementById('provRif')?.value || '').trim();
    const categoria = String(document.getElementById('provCategoria')?.value || '').trim() || 'General';
    const estado = document.getElementById('provEstado')?.value || 'Activo';
    const telefono = String(document.getElementById('provTelefono')?.value || '').trim() || '-';
    const correo = String(document.getElementById('provCorreo')?.value || '').trim() || '-';
    const direccion = String(document.getElementById('provDireccion')?.value || '').trim() || '-';
    const condicionPago = String(document.getElementById('provCondicionPago')?.value || '').trim() || 'Contado';

    if (!nombre || !rif) {
      alert('El nombre y el RIF del proveedor son obligatorios.');
      return;
    }

    const idEdicion = inputProvEditandoId.value;
    if (idEdicion) {
      const idx = proveedores.findIndex(p => String(p.id) === String(idEdicion));
      if (idx !== -1) {
        proveedores[idx] = {
          ...proveedores[idx],
          nombre,
          rif,
          categoria,
          estado,
          telefono,
          correo,
          direccion,
          condicionPago,
          cuentas: cuentasTemporalesFicha.map(c => ({ ...c }))
        };
      }
    } else {
      proveedores.unshift({
        id: 'prov_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        nombre,
        rif,
        categoria,
        estado,
        telefono,
        correo,
        direccion,
        condicionPago,
        cuentas: cuentasTemporalesFicha.map(c => ({ ...c }))
      });
    }

    guardarDatosProveedores();
    cerrarModalFichaProveedor();
    renderizarTodoProveedores();
  });
}

/**
 * Elimina un proveedor por su identificador.
 * @param {string} idProv
 */
function eliminarProveedorPorId(idProv) {
  const prov = proveedores.find(p => String(p.id) === String(idProv));
  if (!prov) return;
  if (!confirm(`¿Eliminar al proveedor "${prov.nombre}"?`)) return;

  proveedores = proveedores.filter(p => String(p.id) !== String(idProv));
  if (ocProveedorId && String(ocProveedorId.value) === String(idProv)) {
    limpiarProveedorSeleccionadoOC();
  }
  guardarDatosProveedores();
  renderizarTodoProveedores();
}

/**
 * Renderiza el directorio de proveedores filtrado por búsqueda.
 */
function renderizarTablaProveedores() {
  if (!tablaProveedores) return;
  const consulta = String(inputBuscarProveedorLista?.value || '').trim().toLowerCase();
  tablaProveedores.innerHTML = '';

  const filtrados = proveedores.filter(function (prov) {
    if (!consulta) return true;
    return [prov.nombre, prov.rif, prov.categoria, prov.telefono, prov.correo]
      .join(' ')
      .toLowerCase()
      .includes(consulta);
  });

  if (filtrados.length === 0) {
    tablaProveedores.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#94a3b8;">No hay proveedores registrados que coincidan.</td></tr>';
    return;
  }

  filtrados.forEach(function (prov) {
    const fila = document.createElement('tr');
    const claseEstado = prov.estado === 'Inactivo' ? 'badge-inactivo' : 'badge-activo';
    const totalCuentas = Array.isArray(prov.cuentas) ? prov.cuentas.length : 0;

    fila.innerHTML = `
      <td><strong>${prov.nombre}</strong></td>
      <td>${prov.rif}<br><small style="color:#94a3b8;">${prov.telefono || '-'} · ${prov.correo || '-'}</small></td>
      <td>${prov.categoria || 'General'}</td>
      <td><span class="${claseEstado}">${prov.estado || 'Activo'}</span></td>
      <td>${totalCuentas}</td>
    `;

    const tdAcc = document.createElement('td');
    tdAcc.className = 'celda-acciones-prov';

    const btnEditar = document.createElement('button');
    btnEditar.type = 'button';
    btnEditar.className = 'btn-editar';
    btnEditar.textContent = '✏️ Editar';
    btnEditar.addEventListener('click', function () {
      abrirModalFichaProveedor(prov);
    });

    const btnEliminar = document.createElement('button');
    btnEliminar.type = 'button';
    btnEliminar.className = 'btn-eliminar';
    btnEliminar.textContent = '🗑️ Eliminar';
    btnEliminar.addEventListener('click', function () {
      eliminarProveedorPorId(prov.id);
    });

    tdAcc.appendChild(btnEditar);
    tdAcc.appendChild(btnEliminar);
    fila.appendChild(tdAcc);
    tablaProveedores.appendChild(fila);
  });
}

if (inputBuscarProveedorLista) {
  inputBuscarProveedorLista.addEventListener('input', renderizarTablaProveedores);
}

// BUSCADOR MODAL DE PROVEEDOR PARA FORMULARIO DE PRODUCTO
/**
 * Renderiza los resultados del modal para asignar proveedor al registrar un producto.
 * @param {string} filtro
 */
function renderizarResultadosModalBuscarProveedor(filtro) {
  if (!listaResultadosBuscarProv) return;
  const consulta = String(filtro || '').trim().toLowerCase();
  listaResultadosBuscarProv.innerHTML = '';

  const filtrados = proveedores.filter(function (prov) {
    if (!consulta) return true;
    return [prov.nombre, prov.rif, prov.categoria].join(' ').toLowerCase().includes(consulta);
  });

  if (filtrados.length === 0) {
    listaResultadosBuscarProv.innerHTML = '<p class="texto-vacio-oc-prov">No se encontraron proveedores.</p>';
    return;
  }

  filtrados.forEach(function (prov) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'item-resultado-prov';
    btn.innerHTML = `
      <strong>${prov.nombre}</strong>
      <small style="color:#c7d2fe;">RIF: ${prov.rif} · ${prov.categoria || 'General'}</small>
    `;
    btn.addEventListener('click', function () {
      const campoProdProv = document.getElementById('prodProveedor');
      if (campoProdProv) campoProdProv.value = prov.nombre;
      if (typeof modalBuscarProveedor.close === 'function') modalBuscarProveedor.close();
    });
    listaResultadosBuscarProv.appendChild(btn);
  });
}

if (btnAbrirBuscarProveedor && modalBuscarProveedor) {
  btnAbrirBuscarProveedor.addEventListener('click', function () {
    if (inputBuscarProveedorModal) inputBuscarProveedorModal.value = '';
    renderizarResultadosModalBuscarProveedor('');
    if (typeof modalBuscarProveedor.showModal === 'function') {
      modalBuscarProveedor.showModal();
    }
  });
}

if (btnCerrarModalBuscarProv && modalBuscarProveedor) {
  btnCerrarModalBuscarProv.addEventListener('click', function () {
    if (typeof modalBuscarProveedor.close === 'function') modalBuscarProveedor.close();
  });
}

if (inputBuscarProveedorModal) {
  inputBuscarProveedorModal.addEventListener('input', function () {
    renderizarResultadosModalBuscarProveedor(inputBuscarProveedorModal.value);
  });
}

if (btnLimpiarSeleccionProv && modalBuscarProveedor) {
  btnLimpiarSeleccionProv.addEventListener('click', function () {
    const campoProdProv = document.getElementById('prodProveedor');
    if (campoProdProv) campoProdProv.value = '';
    if (typeof modalBuscarProveedor.close === 'function') modalBuscarProveedor.close();
  });
}

// SELECCIÓN DE PROVEEDOR EN ÓRDENES DE COMPRA (EN LÍNEA Y MODAL)
/**
 * Asigna un proveedor a la orden de compra en creación.
 * @param {Object} prov
 */
function seleccionarProveedorParaOC(prov) {
  if (!prov) return;
  if (ocProveedorId) ocProveedorId.value = prov.id;
  if (ocProveedorSeleccionadoTexto) ocProveedorSeleccionadoTexto.value = `${prov.nombre} (${prov.rif})`;
  if (textoProveedorElegidoOC) textoProveedorElegidoOC.textContent = `Proveedor seleccionado: ${prov.nombre} — RIF: ${prov.rif}`;
}

/**
 * Limpia el proveedor seleccionado en la orden de compra.
 */
function limpiarProveedorSeleccionadoOC() {
  if (ocProveedorId) ocProveedorId.value = '';
  if (ocProveedorSeleccionadoTexto) ocProveedorSeleccionadoTexto.value = '';
  if (textoProveedorElegidoOC) textoProveedorElegidoOC.textContent = 'Ningún proveedor seleccionado.';
}

/**
 * Muestra coincidencias rápidas al escribir en el buscador en línea de OC.
 * @param {string} filtro
 */
function renderizarResultadosRapidosOC(filtro) {
  if (!listaResultadosProveedorOC) return;
  const consulta = String(filtro || '').trim().toLowerCase();
  listaResultadosProveedorOC.innerHTML = '';

  if (!consulta) return;

  const coincidencias = proveedores
    .filter(p => [p.nombre, p.rif, p.categoria].join(' ').toLowerCase().includes(consulta))
    .slice(0, 8);

  if (coincidencias.length === 0) {
    listaResultadosProveedorOC.innerHTML = '<p class="texto-vacio-oc-prov">Sin coincidencias rápidas.</p>';
    return;
  }

  coincidencias.forEach(function (prov) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'item-prov-oc-resultado';
    btn.innerHTML = `<strong>${prov.nombre}</strong><span>RIF: ${prov.rif} · ${prov.estado || 'Activo'}</span>`;
    btn.addEventListener('click', function () {
      seleccionarProveedorParaOC(prov);
      listaResultadosProveedorOC.innerHTML = '';
    });
    listaResultadosProveedorOC.appendChild(btn);
  });
}

if (ocBuscarProveedorInput) {
  ocBuscarProveedorInput.addEventListener('input', function () {
    renderizarResultadosRapidosOC(ocBuscarProveedorInput.value);
  });
}

/**
 * Renderiza el listado de proveedores dentro del modal de selección para OC.
 * @param {string} filtro
 */
function renderizarResultadosModalProveedorOC(filtro) {
  if (!listaResultadosProveedorOCModal) return;
  const consulta = String(filtro || '').trim().toLowerCase();
  listaResultadosProveedorOCModal.innerHTML = '';

  const filtrados = proveedores
    .filter(p => [p.nombre, p.rif, p.estado, p.categoria].join(' ').toLowerCase().includes(consulta))
    .slice(0, 15);

  if (filtrados.length === 0) {
    listaResultadosProveedorOCModal.innerHTML = '<p class="texto-vacio-oc-prov">No hay proveedores que coincidan con el filtro.</p>';
    return;
  }

  filtrados.forEach(function (prov) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'item-prov-oc-modal';
    btn.innerHTML = `
      <span class="nombre-resultado-prov">${prov.nombre}</span>
      <span class="meta-resultado-prov">RIF: ${prov.rif} · Estado: ${prov.estado || 'Activo'}</span>
    `;
    btn.addEventListener('click', function () {
      seleccionarProveedorParaOC(prov);
      if (typeof modalSeleccionarProveedorOC.close === 'function') {
        modalSeleccionarProveedorOC.close();
      }
    });
    listaResultadosProveedorOCModal.appendChild(btn);
  });
}

/**
 * Abre el modal para buscar y elegir proveedor en una orden de compra.
 */
function abrirModalSeleccionProveedorOC() {
  if (!modalSeleccionarProveedorOC) return;
  if (inputBuscarProveedorOCModal) inputBuscarProveedorOCModal.value = '';
  renderizarResultadosModalProveedorOC('');
  if (typeof modalSeleccionarProveedorOC.showModal === 'function') {
    modalSeleccionarProveedorOC.showModal();
    inputBuscarProveedorOCModal?.focus();
  }
}

if (btnAbrirModalProveedorOC) {
  btnAbrirModalProveedorOC.addEventListener('click', abrirModalSeleccionProveedorOC);
}
if (ocProveedorSeleccionadoTexto) {
  ocProveedorSeleccionadoTexto.addEventListener('click', abrirModalSeleccionProveedorOC);
}
if (btnCerrarModalProveedorOC && modalSeleccionarProveedorOC) {
  btnCerrarModalProveedorOC.addEventListener('click', () => modalSeleccionarProveedorOC.close());
}
if (btnCancelarModalProveedorOC && modalSeleccionarProveedorOC) {
  btnCancelarModalProveedorOC.addEventListener('click', () => modalSeleccionarProveedorOC.close());
}
if (inputBuscarProveedorOCModal) {
  inputBuscarProveedorOCModal.addEventListener('input', function () {
    renderizarResultadosModalProveedorOC(inputBuscarProveedorOCModal.value);
  });
}

// ÍTEMS, CREACIÓN, RECEPCIÓN Y CUENTAS POR PAGAR DE ÓRDENES DE COMPRA
/**
 * Renderiza los ítems cargados en la orden de compra actual y calcula su total.
 */
function renderizarItemsOCActual() {
  if (!tablaItemsOCActual || !ocTotalEstimadoTexto) return;
  tablaItemsOCActual.innerHTML = '';
  const moneda = ocMoneda?.value || 'USD';
  const simbolo = moneda === 'VES' ? 'Bs.' : '$';

  let total = 0;
  if (itemsOcActual.length === 0) {
    tablaItemsOCActual.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#94a3b8;">Sin ítems agregados a la orden de compra.</td></tr>';
    ocTotalEstimadoTexto.textContent = moneda === 'VES' ? '0.00 Bs.' : '$0.00';
    return;
  }

  itemsOcActual.forEach(function (item, idx) {
    const subtotal = Number((item.cantidad * item.costoUnitario).toFixed(2));
    total = Number((total + subtotal).toFixed(2));

    const fila = document.createElement('tr');
    fila.innerHTML = `
      <td>${item.codigo}</td>
      <td>${item.nombre}</td>
      <td>${item.cantidad}</td>
      <td>${simbolo}${Number(item.costoUnitario).toFixed(2)}</td>
      <td><strong>${simbolo}${subtotal.toFixed(2)}</strong></td>
    `;
    const tdQuitar = document.createElement('td');
    const btnQ = document.createElement('button');
    btnQ.type = 'button';
    btnQ.className = 'btn-eliminar';
    btnQ.textContent = '✖';
    btnQ.addEventListener('click', function () {
      itemsOcActual.splice(idx, 1);
      renderizarItemsOCActual();
    });
    tdQuitar.appendChild(btnQ);
    fila.appendChild(tdQuitar);
    tablaItemsOCActual.appendChild(fila);
  });

  ocTotalEstimadoTexto.textContent = moneda === 'VES'
    ? `${total.toFixed(2)} Bs.`
    : `$${total.toFixed(2)}`;
}

if (ocMoneda) {
  ocMoneda.addEventListener('change', renderizarItemsOCActual);
}

if (btnAgregarItemOC) {
  btnAgregarItemOC.addEventListener('click', function () {
    const codigo = String(ocItemCodigo?.value || '').trim() || `PROV-${String(itemsOcActual.length + 1).padStart(3, '0')}`;
    const nombre = String(ocItemNombre?.value || '').trim();
    const cantidad = parseInt(ocItemCantidad?.value || '0', 10);
    const costoUnitario = Number(String(ocItemCosto?.value || '0').replace(',', '.').trim());

    if (!nombre) {
      alert('Ingresa el nombre o descripción del ítem.');
      ocItemNombre?.focus();
      return;
    }
    if (!Number.isFinite(cantidad) || cantidad < 1) {
      alert('La cantidad debe ser al menos 1.');
      return;
    }
    if (!Number.isFinite(costoUnitario) || costoUnitario < 0) {
      alert('El costo unitario debe ser 0 o mayor.');
      return;
    }

    itemsOcActual.push({
      codigo,
      nombre,
      cantidad,
      costoUnitario: Number(costoUnitario.toFixed(2))
    });

    if (ocItemCodigo) ocItemCodigo.value = '';
    if (ocItemNombre) ocItemNombre.value = '';
    if (ocItemCantidad) ocItemCantidad.value = '1';
    if (ocItemCosto) ocItemCosto.value = '0.00';
    renderizarItemsOCActual();
  });
}

/**
 * Genera el siguiente código correlativo para órdenes de compra (OC-001, OC-002...).
 * @returns {string}
 */
function generarCodigoOC() {
  const mayor = ordenesCompra.reduce(function (max, oc) {
    const m = String(oc.codigo || '').match(/(\d+)$/);
    const n = m ? parseInt(m[1], 10) : 0;
    return n > max ? n : max;
  }, 0);
  return `OC-${String(mayor + 1).padStart(3, '0')}`;
}

if (formOrdenCompraProv) {
  formOrdenCompraProv.addEventListener('submit', function (evento) {
    evento.preventDefault();

    const idProv = ocProveedorId?.value || '';
    let prov = proveedores.find(p => String(p.id) === String(idProv));
    if (!prov && ocProveedorSeleccionadoTexto?.value) {
      const txt = ocProveedorSeleccionadoTexto.value.trim().toLowerCase();
      prov = proveedores.find(p => p.nombre.toLowerCase() === txt || `${p.nombre} (${p.rif})`.toLowerCase() === txt);
    }

    if (!prov) {
      alert('Selecciona primero un proveedor válido para emitir la orden de compra.');
      return;
    }
    if (itemsOcActual.length === 0) {
      alert('Agrega al menos un ítem a la orden de compra.');
      return;
    }

    const moneda = ocMoneda?.value || 'USD';
    const condicionPago = ocCondicionPago?.value || 'Contado';
    const nota = String(ocNota?.value || '').trim() || '-';
    const total = Number(
      itemsOcActual.reduce((acc, it) => acc + Number(it.cantidad) * Number(it.costoUnitario), 0).toFixed(2)
    );

    const nuevaOC = {
      id: 'oc_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      codigo: generarCodigoOC(),
      fecha: new Date().toLocaleString(),
      proveedorId: prov.id,
      proveedorNombre: prov.nombre,
      moneda,
      condicionPago,
      nota,
      items: itemsOcActual.map(it => ({
        ...it,
        subtotal: Number((it.cantidad * it.costoUnitario).toFixed(2))
      })),
      total,
      abonado: condicionPago === 'Contado' ? total : 0,
      estado: 'Pendiente'
    };

    ordenesCompra.unshift(nuevaOC);
    itemsOcActual = [];
    formOrdenCompraProv.reset();
    limpiarProveedorSeleccionadoOC();
    renderizarItemsOCActual();
    guardarDatosProveedores();
    renderizarTodoProveedores();
    cambiarVistaInternaOC('ocVistaPendientes');
    alert(`✅ Orden de Compra ${nuevaOC.codigo} emitida en estado Pendiente.`);
  });
}

/**
 * Marca una OC como recibida y actualiza nexstock_inventario_proveedores y movimientos.
 * @param {string} idOC
 */
function recibirOrdenCompra(idOC) {
  const oc = ordenesCompra.find(o => String(o.id) === String(idOC));
  if (!oc || oc.estado !== 'Pendiente') return;

  const fechaRecepcion = new Date().toLocaleString();
  oc.estado = 'Recibida';
  oc.fechaRecepcion = fechaRecepcion;

  (oc.items || []).forEach(function (item) {
    const cant = Number(item.cantidad || 0);
    const costo = Number(item.costoUnitario || 0);

    const existenteProv = inventarioProveedores.find(
      p => p.codigo.toLowerCase() === String(item.codigo).toLowerCase() &&
        p.proveedor.toLowerCase() === String(oc.proveedorNombre).toLowerCase()
    );

    if (existenteProv) {
      existenteProv.stock = Number(existenteProv.stock || 0) + cant;
      existenteProv.ultimoCosto = costo;
      existenteProv.ultimaOC = oc.codigo;
      existenteProv.fechaActualizacion = fechaRecepcion;
    } else {
      inventarioProveedores.unshift({
        id: 'inv_prov_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        codigo: item.codigo,
        nombre: item.nombre,
        proveedor: oc.proveedorNombre,
        stock: cant,
        ultimoCosto: costo,
        ultimaOC: oc.codigo,
        fechaActualizacion: fechaRecepcion
      });
    }

    if (Array.isArray(window.movimientos)) {
      window.movimientos.unshift({
        fecha: fechaRecepcion,
        producto: `${item.nombre} [${item.codigo}]`,
        tipo: 'ENTRADA',
        cantidad: cant,
        nota: `Recepción ${oc.codigo} — Proveedor: ${oc.proveedorNombre}`
      });
    }
  });

  if (typeof guardarTodo === 'function') {
    guardarTodo();
  }
  guardarDatosProveedores();
  renderizarTodoProveedores();
  if (typeof window.refrescarModuloAdmin === 'function') {
    window.refrescarModuloAdmin();
  }
  cambiarVistaInternaOC('ocVistaRecepcion');
  alert(`📥 Orden de Compra ${oc.codigo} marcada como Recibida.`);
}

/**
 * Registra un abono parcial o total sobre una orden de compra en cuentas por pagar.
 * @param {string} idOC
 */
function registrarAbonoOC(idOC) {
  const oc = ordenesCompra.find(o => String(o.id) === String(idOC));
  if (!oc) return;
  const saldoPendiente = Math.max(0, Number((Number(oc.total || 0) - Number(oc.abonado || 0)).toFixed(2)));
  if (saldoPendiente <= 0) {
    alert('Esta orden de compra ya está pagada en su totalidad.');
    return;
  }

  const entrada = prompt(`Saldo pendiente de ${oc.codigo}: ${saldoPendiente.toFixed(2)}. ¿Cuánto deseas abonar?`, saldoPendiente.toFixed(2));
  if (entrada === null) return;
  const montoAbono = Number(String(entrada).replace(',', '.').trim());
  if (!Number.isFinite(montoAbono) || montoAbono <= 0 || montoAbono > saldoPendiente) {
    alert('Ingresa un monto de abono válido y menor o igual al saldo pendiente.');
    return;
  }

  oc.abonado = Number((Number(oc.abonado || 0) + montoAbono).toFixed(2));
  guardarDatosProveedores();
  renderizarTodoProveedores();
}

/**
 * Renderiza las tablas y contadores de órdenes de compra pendientes y recibidas.
 */
function renderizarListasOC() {
  const pendientes = ordenesCompra.filter(o => o.estado !== 'Recibida');
  const recibidas = ordenesCompra.filter(o => o.estado === 'Recibida');

  if (contadorOcPendientes) contadorOcPendientes.textContent = String(pendientes.length);
  if (contadorOcRecepcion) contadorOcRecepcion.textContent = String(recibidas.length);

  if (tablaOcPendientes) {
    tablaOcPendientes.innerHTML = '';
    if (pendientes.length === 0) {
      tablaOcPendientes.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#94a3b8;">No hay órdenes de compra pendientes.</td></tr>';
    } else {
      pendientes.forEach(function (oc) {
        const fila = document.createElement('tr');
        const sim = oc.moneda === 'VES' ? 'Bs.' : '$';
        const resumenItems = (oc.items || []).map(i => `• [${i.codigo}] ${i.nombre} x${i.cantidad}`).join('<br>');

        fila.innerHTML = `
          <td><strong>${oc.codigo}</strong><br><small style="color:#94a3b8;">${oc.fecha}</small></td>
          <td><strong>${oc.proveedorNombre}</strong><br><small style="color:#a5b4fc;">${oc.condicionPago}</small></td>
          <td>${resumenItems}</td>
          <td><strong>${sim}${Number(oc.total || 0).toFixed(2)}</strong></td>
          <td><span class="badge-estado badge-en-ruta">${oc.estado}</span></td>
        `;

        const tdAcc = document.createElement('td');
        const btnRecibir = document.createElement('button');
        btnRecibir.type = 'button';
        btnRecibir.className = 'btn-accion';
        btnRecibir.style.marginTop = '0';
        btnRecibir.textContent = '📥 Recibir OC';
        btnRecibir.addEventListener('click', function () {
          recibirOrdenCompra(oc.id);
        });
        tdAcc.appendChild(btnRecibir);
        fila.appendChild(tdAcc);
        tablaOcPendientes.appendChild(fila);
      });
    }
  }

  if (tablaOcRecepcion) {
    tablaOcRecepcion.innerHTML = '';
    if (recibidas.length === 0) {
      tablaOcRecepcion.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#94a3b8;">Aún no hay órdenes de compra recibidas.</td></tr>';
    } else {
      recibidas.forEach(function (oc) {
        const fila = document.createElement('tr');
        const sim = oc.moneda === 'VES' ? 'Bs.' : '$';
        const resumenItems = (oc.items || []).map(i => `• [${i.codigo}] ${i.nombre} x${i.cantidad}`).join('<br>');

        fila.innerHTML = `
          <td><strong>${oc.codigo}</strong><br><small style="color:#94a3b8;">${oc.fechaRecepcion || oc.fecha}</small></td>
          <td><strong>${oc.proveedorNombre}</strong></td>
          <td>${resumenItems}</td>
          <td><strong>${sim}${Number(oc.total || 0).toFixed(2)}</strong></td>
          <td><span class="badge-estado badge-entregada">Recibida</span></td>
          <td><small style="color:#86efac;">Registrada en Inventario de Proveedores</small></td>
        `;
        tablaOcRecepcion.appendChild(fila);
      });
    }
  }
}

/**
 * Renderiza la tabla de inventario recibido desde órdenes de compra de proveedores.
 */
function renderizarInventarioProveedores() {
  if (!tablaInventarioProveedores) return;
  const consulta = String(inputBuscarInventarioActualProv?.value || '').trim().toLowerCase();
  tablaInventarioProveedores.innerHTML = '';

  const filtrados = inventarioProveedores.filter(function (item) {
    if (!consulta) return true;
    return [item.codigo, item.nombre, item.proveedor, item.ultimaOC].join(' ').toLowerCase().includes(consulta);
  });

  if (filtrados.length === 0) {
    tablaInventarioProveedores.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#94a3b8;">No hay productos recibidos de proveedores.</td></tr>';
    return;
  }

  filtrados.forEach(function (item) {
    const fila = document.createElement('tr');
    fila.innerHTML = `
      <td><strong>${item.codigo}</strong></td>
      <td>${item.nombre}</td>
      <td>${item.proveedor}</td>
      <td><strong>${Number(item.stock || 0)}</strong></td>
      <td>$${Number(item.ultimoCosto || 0).toFixed(2)}</td>
      <td>${item.ultimaOC || '-'}</td>
    `;
    tablaInventarioProveedores.appendChild(fila);
  });
}

if (inputBuscarInventarioActualProv) {
  inputBuscarInventarioActualProv.addEventListener('input', renderizarInventarioProveedores);
}

/**
 * Renderiza la tabla de cuentas por pagar a proveedores.
 */
function renderizarCuentasPorPagar() {
  if (!tablaCuentasPorPagar) return;
  tablaCuentasPorPagar.innerHTML = '';

  if (ordenesCompra.length === 0) {
    tablaCuentasPorPagar.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#94a3b8;">No hay cuentas por pagar registradas.</td></tr>';
    return;
  }

  ordenesCompra.forEach(function (oc) {
    const sim = oc.moneda === 'VES' ? 'Bs.' : '$';
    const total = Number(oc.total || 0);
    const abonado = Number(oc.abonado || 0);
    const saldo = Math.max(0, Number((total - abonado).toFixed(2)));

    const fila = document.createElement('tr');
    fila.innerHTML = `
      <td><strong>${oc.codigo}</strong></td>
      <td>${oc.proveedorNombre}</td>
      <td>${oc.condicionPago}</td>
      <td>${sim}${total.toFixed(2)}</td>
      <td>${sim}${abonado.toFixed(2)}</td>
      <td><strong>${sim}${saldo.toFixed(2)}</strong></td>
    `;

    const tdAcc = document.createElement('td');
    if (saldo > 0) {
      const btnAbonar = document.createElement('button');
      btnAbonar.type = 'button';
      btnAbonar.className = 'btn-secundario';
      btnAbonar.textContent = '💵 Abonar';
      btnAbonar.addEventListener('click', function () {
        registrarAbonoOC(oc.id);
      });
      tdAcc.appendChild(btnAbonar);
    } else {
      tdAcc.innerHTML = '<span class="badge-estado badge-entregada">Pagada</span>';
    }
    fila.appendChild(tdAcc);
    tablaCuentasPorPagar.appendChild(fila);
  });
}

// EXPORTAR E IMPORTAR JSON DE PROVEEDORES
if (btnExportarProveedoresJSON) {
  btnExportarProveedoresJSON.addEventListener('click', function () {
    const paquete = {
      proveedores,
      ordenesCompra,
      inventarioProveedores,
      exportadoEn: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(paquete, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nexstock_proveedores_compras.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
}

if (btnImportarProveedoresJSON && inputImportarProveedoresJSON) {
  btnImportarProveedoresJSON.addEventListener('click', function () {
    inputImportarProveedoresJSON.click();
  });

  inputImportarProveedoresJSON.addEventListener('change', function () {
    const archivo = inputImportarProveedoresJSON.files[0];
    if (!archivo) return;
    const lector = new FileReader();
    lector.onload = function (e) {
      try {
        const datos = JSON.parse(e.target.result);
        if (Array.isArray(datos.proveedores)) proveedores = datos.proveedores;
        if (Array.isArray(datos.ordenesCompra)) ordenesCompra = datos.ordenesCompra;
        if (Array.isArray(datos.inventarioProveedores)) inventarioProveedores = datos.inventarioProveedores;
        guardarDatosProveedores();
        renderizarTodoProveedores();
        alert('✅ Datos de proveedores importados correctamente.');
      } catch (err) {
        alert('❌ El archivo JSON no es válido.');
      }
      inputImportarProveedoresJSON.value = '';
    };
    lector.readAsText(archivo);
  });
}

/**
 * Actualiza todas las vistas y tablas del módulo de proveedores y compras.
 */
function renderizarTodoProveedores() {
  sincronizarTasaManualProveedores();
  renderizarTablaProveedores();
  renderizarListasOC();
  renderizarItemsOCActual();
  renderizarInventarioProveedores();
  renderizarCuentasPorPagar();
}

window.refrescarModuloProveedores = function () {
  proveedores = JSON.parse(localStorage.getItem(CLAVE_PROVEEDORES)) || [];
  ordenesCompra = JSON.parse(localStorage.getItem(CLAVE_ORDENES_COMPRA)) || [];
  inventarioProveedores = JSON.parse(localStorage.getItem(CLAVE_INVENTARIO_PROVEEDORES)) || [];
  renderizarTodoProveedores();
};

renderizarTodoProveedores();