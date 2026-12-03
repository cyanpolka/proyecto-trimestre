// ============================================================================
// MÓDULO DE ÓRDENES DE ENTREGA Y MESA DE DESPACHO: js/ordenes.js
// Gestiona creación de órdenes (domiciliario o Retiro en Sede), buscador
// unificado de productos, descuento y devolución de stock, entrega con
// pago/tasa/comprobante, filtros (estado, domiciliario y proveedor) y
// acciones directas de Relación de Despacho, Factura y Guía en PDF.
// ============================================================================

const CLAVE_ORDENES = 'app_ordenes';
const METODOS_PAGO_DIVISAS = ['Dólares', 'Zelle', 'Binance'];
const VALOR_RETIRO_EN_SEDE = '__RETIRO_EN_SEDE__';
const ETIQUETA_RETIRO_EN_SEDE = '🏢 Retiro en Sede';

let ordenes = JSON.parse(localStorage.getItem(CLAVE_ORDENES)) || [];
let itemsOrdenActual = [];
let comprobanteEntregaDataURL = '';

ordenes = ordenes.map(function (orden, idx) {
  const esRetiroSede =
    orden.domiciliarioId === VALOR_RETIRO_EN_SEDE ||
    orden.domiciliarioId === 'retiro-en-sede' ||
    orden.domiciliarioNombre === ETIQUETA_RETIRO_EN_SEDE ||
    orden.domiciliarioNombre === 'Retiro en Sede';

  return {
    ...orden,
    id: orden.id ? String(orden.id) : String(Date.now() + idx),
    codigo: orden.codigo || `ORD-${String(idx + 1).padStart(3, '0')}`,
    fecha: orden.fecha || new Date().toLocaleString(),
    clienteNombre: orden.clienteNombre || '-',
    clienteCedula: orden.clienteCedula || '-',
    clienteTelefono: orden.clienteTelefono || '-',
    clienteUbicacion: orden.clienteUbicacion || (esRetiroSede ? 'Retiro en Sede' : '-'),
    domiciliarioId: esRetiroSede ? VALOR_RETIRO_EN_SEDE : (orden.domiciliarioId ? String(orden.domiciliarioId) : ''),
    domiciliarioNombre: esRetiroSede ? ETIQUETA_RETIRO_EN_SEDE : (orden.domiciliarioNombre || 'Sin asignar'),
    tasaDia: Number.isFinite(Number(orden.tasaDia)) ? Number(orden.tasaDia) : 0,
    items: Array.isArray(orden.items) ? orden.items : [],
    total: Number.isFinite(Number(orden.total)) ? Number(orden.total) : 0,
    estado: orden.estado || 'En Ruta',
    motivoCancelacion: orden.motivoCancelacion || '',
    metodoPago: orden.metodoPago || '',
    tasaAplicada: Number.isFinite(Number(orden.tasaAplicada)) ? Number(orden.tasaAplicada) : 0,
    montoRecaudadoBs: Number.isFinite(Number(orden.montoRecaudadoBs)) ? Number(orden.montoRecaudadoBs) : 0,
    montoRecaudadoUsd: Number.isFinite(Number(orden.montoRecaudadoUsd)) ? Number(orden.montoRecaudadoUsd) : 0,
    comprobanteImg: orden.comprobanteImg || '',
    fechaEntrega: orden.fechaEntrega || ''
  };
});

window.ordenes = ordenes;

const modalCrearOrden = document.getElementById('modalCrearOrden');
const btnToggleCrearOrden = document.getElementById('btnToggleCrearOrden');
const btnCerrarCrearOrden = document.getElementById('btnCerrarCrearOrden');
const btnCancelarCrearOrden = document.getElementById('btnCancelarCrearOrden');

const formOrden = document.getElementById('formOrden');
const selectOrdDomiciliario = document.getElementById('ordDomiciliario');
const inputOrdTasaDia = document.getElementById('ordTasaDia');
const inputBuscarProductoOrden = document.getElementById('buscarProductoOrden');
const listaDesplegableProductos = document.getElementById('listaDesplegableProductos');
const selectOrdProducto = document.getElementById('ordSelectProducto');
const inputOrdCantidadProducto = document.getElementById('ordCantidadProducto');
const btnAgregarItemOrden = document.getElementById('btnAgregarItemOrden');
const tablaItemsOrden = document.getElementById('tablaItemsOrden');
const spanOrdTotalCalculado = document.getElementById('ordTotalCalculado');

const inputBuscarOrden = document.getElementById('buscarOrden');
const selectFiltroEstadoOrden = document.getElementById('filtroEstadoOrden');
const selectFiltroDomiciliarioOrden = document.getElementById('filtroDomiciliarioOrden');
const selectFiltroProveedorOrden = document.getElementById('filtroProveedorOrden');
const tablaHistorialOrdenes = document.getElementById('tablaHistorialOrdenes');

const panelCancelarOrden = document.getElementById('panelCancelarOrden');
const spanCancelarCodigoOrden = document.getElementById('cancelarCodigoOrden');
const inputCancelarOrdenId = document.getElementById('cancelarOrdenId');
const inputMotivoCancelacion = document.getElementById('inputMotivoCancelacion');
const btnConfirmarCancelarOrden = document.getElementById('btnConfirmarCancelarOrden');
const btnCerrarPanelCancelar = document.getElementById('btnCerrarPanelCancelar');

const panelEntregarOrden = document.getElementById('panelEntregarOrden');
const spanEntregarCodigoOrden = document.getElementById('entregarCodigoOrden');
const elEntregarTotalBaseUsd = document.getElementById('entregarTotalBaseUsd');
const inputEntregarOrdenId = document.getElementById('entregarOrdenId');
const selectMetodoPagoOrden = document.getElementById('selectMetodoPagoOrden');
const bloquePagoBolivares = document.getElementById('bloquePagoBolivares');
const inputTasaPagoOrden = document.getElementById('inputTasaPagoOrden');
const inputMontoBolivaresOrden = document.getElementById('inputMontoBolivaresOrden');
const elAyudaEquivalenciaBs = document.getElementById('ayudaEquivalenciaBs');
const inputComprobanteOrden = document.getElementById('inputComprobanteOrden');
const previewComprobanteOrden = document.getElementById('previewComprobanteOrden');
const btnConfirmarEntregarOrden = document.getElementById('btnConfirmarEntregarOrden');
const btnCerrarPanelEntregar = document.getElementById('btnCerrarPanelEntregar');

/**
 * Persiste el arreglo de órdenes en localStorage y sincroniza window.ordenes.
 * @returns {boolean}
 */
function guardarOrdenesEnStorage() {
  try {
    localStorage.setItem(CLAVE_ORDENES, JSON.stringify(ordenes));
    window.ordenes = ordenes;
    return true;
  } catch (error) {
    alert('No se pudieron guardar las órdenes en localStorage (posible exceso de tamaño por imágenes).');
    return false;
  }
}

/**
 * Abre o cierra la mesa de despacho para crear una orden.
 * @param {boolean} abrir
 */
function alternarPanelCrearOrden(abrir) {
  if (!modalCrearOrden) return;
  if (abrir) {
    cerrarPanelCancelarOrden();
    cerrarPanelEntregarOrden();
    poblarSelectDomiciliariosOrden();
    poblarSelectProductosOrden('', false);

    const tasaRef = Number(localStorage.getItem('app_tasa_cambio'));
    if (inputOrdTasaDia && !inputOrdTasaDia.value && Number.isFinite(tasaRef) && tasaRef > 0) {
      inputOrdTasaDia.value = tasaRef.toFixed(2);
    }

    if (typeof window.refrescarModuloClientes === 'function') {
      window.refrescarModuloClientes();
    }

    modalCrearOrden.classList.add('abierta');
    document.body.classList.add('sin-scroll');
  } else {
    modalCrearOrden.classList.remove('abierta');
    if (typeof listaDesplegableClientes !== 'undefined' && listaDesplegableClientes) {
      listaDesplegableClientes.classList.remove('visible');
    }
    if (listaDesplegableProductos) {
      listaDesplegableProductos.classList.remove('visible');
    }
    const panelEntAbierto = panelEntregarOrden && panelEntregarOrden.style.display === 'block';
    const panelCanAbierto = panelCancelarOrden && panelCancelarOrden.style.display === 'block';
    if (!panelEntAbierto && !panelCanAbierto) {
      document.body.classList.remove('sin-scroll');
    }
  }
}

if (btnToggleCrearOrden) {
  btnToggleCrearOrden.addEventListener('click', function () {
    alternarPanelCrearOrden(true);
  });
}

if (btnCerrarCrearOrden) {
  btnCerrarCrearOrden.addEventListener('click', function () {
    alternarPanelCrearOrden(false);
  });
}

if (btnCancelarCrearOrden) {
  btnCancelarCrearOrden.addEventListener('click', function () {
    limpiarFormularioOrden();
    alternarPanelCrearOrden(false);
  });
}

/**
 * Rellena el selector de domiciliarios incluyendo la opción de Retiro en Sede.
 */
function poblarSelectDomiciliariosOrden() {
  if (!selectOrdDomiciliario) return;
  const valorPrevio = selectOrdDomiciliario.value;
  const listaDom = Array.isArray(window.domiciliarios)
    ? window.domiciliarios
    : (typeof domiciliarios !== 'undefined' ? domiciliarios : []);

  selectOrdDomiciliario.innerHTML = '';

  const optDefault = document.createElement('option');
  optDefault.value = '';
  optDefault.textContent = '-- Selecciona domiciliario o Retiro en Sede --';
  selectOrdDomiciliario.appendChild(optDefault);

  const optSede = document.createElement('option');
  optSede.value = VALOR_RETIRO_EN_SEDE;
  optSede.textContent = `${ETIQUETA_RETIRO_EN_SEDE} (Entrega directa en local)`;
  selectOrdDomiciliario.appendChild(optSede);

  listaDom.forEach(function (dom) {
    const opt = document.createElement('option');
    opt.value = String(dom.id);
    opt.textContent = `${dom.nombre} (${dom.vehiculo || 'Reparto'})`;
    selectOrdDomiciliario.appendChild(opt);
  });

  if (valorPrevio) {
    selectOrdDomiciliario.value = valorPrevio;
  }
}

if (selectOrdDomiciliario) {
  selectOrdDomiciliario.addEventListener('change', function () {
    const campoUbicacion = document.getElementById('ordClienteUbicacion');
    if (selectOrdDomiciliario.value === VALOR_RETIRO_EN_SEDE && campoUbicacion) {
      if (!String(campoUbicacion.value || '').trim()) {
        campoUbicacion.value = 'Retiro en Sede';
      }
    }
  });
}

/**
 * Rellena el selector de domiciliarios / sede en el filtro del historial de órdenes.
 */
function poblarFiltroDomiciliariosHistorial() {
  if (!selectFiltroDomiciliarioOrden) return;
  const valorActual = selectFiltroDomiciliarioOrden.value || 'todos';
  const listaDom = Array.isArray(window.domiciliarios)
    ? window.domiciliarios
    : (typeof domiciliarios !== 'undefined' ? domiciliarios : []);

  const opcionesMap = new Map();
  listaDom.forEach(function (dom) {
    if (dom && dom.id != null) {
      opcionesMap.set(String(dom.id), `${dom.nombre} (${dom.vehiculo || 'Reparto'})`);
    }
  });

  ordenes.forEach(function (ord) {
    if (!ord.domiciliarioId && !ord.domiciliarioNombre) return;
    if (ord.domiciliarioId === VALOR_RETIRO_EN_SEDE || ord.domiciliarioNombre === ETIQUETA_RETIRO_EN_SEDE) {
      opcionesMap.set(VALOR_RETIRO_EN_SEDE, ETIQUETA_RETIRO_EN_SEDE);
      return;
    }
    const idStr = String(ord.domiciliarioId || ord.domiciliarioNombre);
    if (!opcionesMap.has(idStr)) {
      opcionesMap.set(idStr, ord.domiciliarioNombre || idStr);
    }
  });

  selectFiltroDomiciliarioOrden.innerHTML = '';

  const optTodos = document.createElement('option');
  optTodos.value = 'todos';
  optTodos.textContent = 'Todos (Domiciliarios y Sede)';
  selectFiltroDomiciliarioOrden.appendChild(optTodos);

  if (!opcionesMap.has(VALOR_RETIRO_EN_SEDE)) {
    const optSedeBase = document.createElement('option');
    optSedeBase.value = VALOR_RETIRO_EN_SEDE;
    optSedeBase.textContent = ETIQUETA_RETIRO_EN_SEDE;
    selectFiltroDomiciliarioOrden.appendChild(optSedeBase);
  }

  opcionesMap.forEach(function (etiqueta, clave) {
    const opt = document.createElement('option');
    opt.value = clave;
    opt.textContent = etiqueta;
    selectFiltroDomiciliarioOrden.appendChild(opt);
  });

  const existeValor = Array.from(selectFiltroDomiciliarioOrden.options).some(o => o.value === valorActual);
  selectFiltroDomiciliarioOrden.value = existeValor ? valorActual : 'todos';
}

/**
 * Obtiene el proveedor asociado a un ítem de orden (desde el ítem o buscando en productos).
 * @param {Object} item
 * @param {Array<Object>} listaProd
 * @returns {string}
 */
function obtenerProveedorDeItemOrden(item, listaProd) {
  if (item && String(item.proveedor || '').trim()) {
    return String(item.proveedor).trim();
  }
  const prodMatch = listaProd.find(
    p =>
      String(p.id) === String(item?.productoId) ||
      String(p.codigoId || '').toLowerCase() === String(item?.codigoId || '').toLowerCase()
  );
  return prodMatch && String(prodMatch.proveedor || '').trim()
    ? String(prodMatch.proveedor).trim()
    : '';
}

/**
 * Rellena el selector de proveedores en el filtro del historial de órdenes.
 */
function poblarFiltroProveedoresHistorial() {
  if (!selectFiltroProveedorOrden) return;
  const valorActual = selectFiltroProveedorOrden.value || 'todos';

  const listaProd = Array.isArray(window.productos)
    ? window.productos
    : (JSON.parse(localStorage.getItem('app_productos')) || []);
  const listaProv = Array.isArray(window.proveedores)
    ? window.proveedores
    : (JSON.parse(localStorage.getItem('nexstock_proveedores')) || []);

  const proveedoresMap = new Map();

  listaProv.forEach(function (prov) {
    const nombre = String(prov?.nombre || '').trim();
    if (nombre) {
      proveedoresMap.set(nombre.toLowerCase(), nombre);
    }
  });

  listaProd.forEach(function (prod) {
    const nombre = String(prod?.proveedor || '').trim();
    if (nombre) {
      proveedoresMap.set(nombre.toLowerCase(), nombre);
    }
  });

  ordenes.forEach(function (ord) {
    (ord.items || []).forEach(function (item) {
      const nombre = obtenerProveedorDeItemOrden(item, listaProd);
      if (nombre) {
        proveedoresMap.set(nombre.toLowerCase(), nombre);
      }
    });
  });

  selectFiltroProveedorOrden.innerHTML = '';

  const optTodos = document.createElement('option');
  optTodos.value = 'todos';
  optTodos.textContent = 'Todos los proveedores';
  selectFiltroProveedorOrden.appendChild(optTodos);

  Array.from(proveedoresMap.entries())
    .sort((a, b) => a[1].localeCompare(b[1], 'es'))
    .forEach(function ([claveLower, nombreVisible]) {
      const opt = document.createElement('option');
      opt.value = claveLower;
      opt.textContent = nombreVisible;
      selectFiltroProveedorOrden.appendChild(opt);
    });

  const existeValor = Array.from(selectFiltroProveedorOrden.options).some(o => o.value === valorActual);
  selectFiltroProveedorOrden.value = existeValor ? valorActual : 'todos';
}

/**
 * Selecciona un producto desde la lista desplegable unificada de la Estación 03.
 * @param {Object} prod
 */
function seleccionarProductoEnComboOrden(prod) {
  if (!prod) return;
  if (selectOrdProducto) {
    selectOrdProducto.value = String(prod.id);
  }
  if (inputBuscarProductoOrden) {
    inputBuscarProductoOrden.value = `[${prod.codigoId}] ${prod.nombre} — $${Number(prod.precio || 0).toFixed(2)} (Disp: ${prod.stock})`;
  }
  if (listaDesplegableProductos) {
    listaDesplegableProductos.classList.remove('visible');
  }
}

/**
 * Sincroniza el selector oculto y el buscador desplegable unificado de productos en Estación 03.
 * @param {string} [filtroTexto='']
 * @param {boolean} [mostrarLista=false]
 */
function poblarSelectProductosOrden(filtroTexto = '', mostrarLista = false) {
  const listaProd = Array.isArray(window.productos)
    ? window.productos
    : (JSON.parse(localStorage.getItem('app_productos')) || []);

  const disponibles = listaProd.filter(p => Number(p.stock || 0) > 0);
  const valorPrevio = selectOrdProducto ? selectOrdProducto.value : '';

  if (selectOrdProducto) {
    selectOrdProducto.innerHTML = '';
    if (disponibles.length === 0) {
      selectOrdProducto.innerHTML = '<option value="">Primero agrega productos con stock al inventario...</option>';
    } else {
      const optDefault = document.createElement('option');
      optDefault.value = '';
      optDefault.textContent = '-- Selecciona un producto --';
      selectOrdProducto.appendChild(optDefault);

      disponibles.forEach(function (prod) {
        const opt = document.createElement('option');
        opt.value = String(prod.id);
        opt.textContent = `[${prod.codigoId}] ${prod.nombre} — $${Number(prod.precio || 0).toFixed(2)} (Disp: ${prod.stock})`;
        selectOrdProducto.appendChild(opt);
      });

      if (valorPrevio && disponibles.some(p => String(p.id) === String(valorPrevio))) {
        selectOrdProducto.value = valorPrevio;
      }
    }
  }

  if (!listaDesplegableProductos) return;
  const consulta = String(filtroTexto || '').trim().toLowerCase();
  listaDesplegableProductos.innerHTML = '';

  if (disponibles.length === 0) {
    const vacia = document.createElement('div');
    vacia.className = 'opcion-cliente-vacia';
    vacia.textContent = 'No hay productos con stock disponible en el inventario.';
    listaDesplegableProductos.appendChild(vacia);
  } else {
    const filtrados = disponibles.filter(function (prod) {
      if (!consulta) return true;
      return [prod.nombre, prod.codigoId, prod.proveedor]
        .join(' ')
        .toLowerCase()
        .includes(consulta);
    });

    if (filtrados.length === 0) {
      const sinCoincidencia = document.createElement('div');
      sinCoincidencia.className = 'opcion-cliente-vacia';
      sinCoincidencia.textContent = 'No se encontraron productos disponibles con ese nombre.';
      listaDesplegableProductos.appendChild(sinCoincidencia);
    } else {
      filtrados.forEach(function (prod) {
        const opcion = document.createElement('div');
        opcion.className = 'opcion-cliente-combo';
        opcion.setAttribute('role', 'option');
        opcion.innerHTML = `
          <strong>[${prod.codigoId}] ${prod.nombre}</strong> — $${Number(prod.precio || 0).toFixed(2)}
          <small>Disponible: ${prod.stock} und. · Prov: ${prod.proveedor || '-'}</small>
        `;
        opcion.addEventListener('click', function () {
          seleccionarProductoEnComboOrden(prod);
        });
        listaDesplegableProductos.appendChild(opcion);
      });
    }
  }

  if (mostrarLista) {
    listaDesplegableProductos.classList.add('visible');
  }
}

if (inputBuscarProductoOrden) {
  inputBuscarProductoOrden.addEventListener('focus', function () {
    const idSeleccionado = selectOrdProducto?.value || '';
    const textoFiltro = idSeleccionado ? '' : inputBuscarProductoOrden.value;
    poblarSelectProductosOrden(textoFiltro, true);
  });

  inputBuscarProductoOrden.addEventListener('input', function () {
    if (selectOrdProducto) {
      selectOrdProducto.value = '';
    }
    poblarSelectProductosOrden(inputBuscarProductoOrden.value, true);
  });
}

document.addEventListener('click', function (evento) {
  if (!listaDesplegableProductos || !inputBuscarProductoOrden) return;
  const clicDentro =
    evento.target === inputBuscarProductoOrden ||
    listaDesplegableProductos.contains(evento.target);

  if (!clicDentro) {
    listaDesplegableProductos.classList.remove('visible');
  }
});

/**
 * Renderiza la tabla del manifiesto de carga en vivo y actualiza el total en USD.
 */
function renderizarItemsOrdenActual() {
  if (!tablaItemsOrden || !spanOrdTotalCalculado) return;
  tablaItemsOrden.innerHTML = '';

  let total = 0;
  if (itemsOrdenActual.length === 0) {
    tablaItemsOrden.innerHTML =
      '<tr><td colspan="6" style="text-align:center;color:#64748b;">Aún no has cargado productos a esta orden.</td></tr>';
    spanOrdTotalCalculado.textContent = '0.00';
    return;
  }

  itemsOrdenActual.forEach(function (item, idx) {
    const subtotal = Number((item.cantidad * item.precioUnitario).toFixed(2));
    total = Number((total + subtotal).toFixed(2));

    const fila = document.createElement('tr');
    fila.innerHTML = `
      <td>${item.codigoId}</td>
      <td>${item.nombre}</td>
      <td>$${Number(item.precioUnitario).toFixed(2)}</td>
      <td>${item.cantidad}</td>
      <td><strong>$${subtotal.toFixed(2)}</strong></td>
    `;

    const tdQuitar = document.createElement('td');
    const btnQuitar = document.createElement('button');
    btnQuitar.type = 'button';
    btnQuitar.className = 'btn-quitar-item';
    btnQuitar.textContent = '✖';
    btnQuitar.addEventListener('click', function () {
      itemsOrdenActual.splice(idx, 1);
      renderizarItemsOrdenActual();
    });
    tdQuitar.appendChild(btnQuitar);
    fila.appendChild(tdQuitar);
    tablaItemsOrden.appendChild(fila);
  });

  spanOrdTotalCalculado.textContent = total.toFixed(2);
}

if (btnAgregarItemOrden) {
  btnAgregarItemOrden.addEventListener('click', function () {
    let idProd = selectOrdProducto?.value || '';
    const cantidad = parseInt(inputOrdCantidadProducto?.value || '0', 10);

    const listaProd = Array.isArray(window.productos)
      ? window.productos
      : (JSON.parse(localStorage.getItem('app_productos')) || []);

    let prod = listaProd.find(p => String(p.id) === String(idProd));

    // Si escribió el nombre exacto o código sin hacer clic en la lista, intenta resolverlo
    if (!prod && inputBuscarProductoOrden && inputBuscarProductoOrden.value.trim()) {
      const consulta = inputBuscarProductoOrden.value.trim().toLowerCase();
      const disponibles = listaProd.filter(p => Number(p.stock || 0) > 0);
      prod = disponibles.find(
        p =>
          String(p.nombre || '').toLowerCase() === consulta ||
          String(p.codigoId || '').toLowerCase() === consulta
      );
      if (!prod) {
        const coincidencias = disponibles.filter(p =>
          [p.nombre, p.codigoId].join(' ').toLowerCase().includes(consulta)
        );
        if (coincidencias.length === 1) {
          prod = coincidencias[0];
        }
      }
    }

    if (!prod) {
      alert('Busca y selecciona un producto válido de la lista.');
      inputBuscarProductoOrden?.focus();
      return;
    }

    if (!Number.isFinite(cantidad) || cantidad < 1) {
      alert('La cantidad debe ser al menos 1.');
      return;
    }

    const yaCargado = itemsOrdenActual.find(it => String(it.productoId) === String(prod.id));
    const cantidadTotalSolicitada = (yaCargado ? yaCargado.cantidad : 0) + cantidad;

    if (cantidadTotalSolicitada > Number(prod.stock || 0)) {
      alert(`Stock insuficiente para "${prod.nombre}". Disponible: ${prod.stock} unidades.`);
      return;
    }

    if (yaCargado) {
      yaCargado.cantidad = cantidadTotalSolicitada;
    } else {
      itemsOrdenActual.push({
        productoId: prod.id,
        codigoId: prod.codigoId,
        nombre: prod.nombre,
        proveedor: prod.proveedor || '',
        precioUnitario: Number(prod.precio || 0),
        cantidad: cantidad
      });
    }

    if (selectOrdProducto) selectOrdProducto.value = '';
    if (inputBuscarProductoOrden) inputBuscarProductoOrden.value = '';
    if (inputOrdCantidadProducto) inputOrdCantidadProducto.value = '1';
    poblarSelectProductosOrden('', false);
    renderizarItemsOrdenActual();
  });
}

/**
 * Genera el siguiente código correlativo de orden (ORD-001, ORD-002...).
 * @returns {string}
 */
function generarCodigoOrden() {
  const mayor = ordenes.reduce(function (max, ord) {
    const match = String(ord.codigo || '').match(/(\d+)$/);
    const num = match ? parseInt(match[1], 10) : 0;
    return num > max ? num : max;
  }, 0);
  return `ORD-${String(mayor + 1).padStart(3, '0')}`;
}

/**
 * Reinicia los campos y el manifiesto de carga del formulario de nueva orden.
 */
function limpiarFormularioOrden() {
  if (formOrden) formOrden.reset();
  itemsOrdenActual = [];
  if (typeof selectClienteExistenteOrden !== 'undefined' && selectClienteExistenteOrden) {
    selectClienteExistenteOrden.value = '';
  }
  if (selectOrdProducto) {
    selectOrdProducto.value = '';
  }
  if (inputBuscarProductoOrden) {
    inputBuscarProductoOrden.value = '';
  }
  if (listaDesplegableProductos) {
    listaDesplegableProductos.classList.remove('visible');
  }
  renderizarItemsOrdenActual();
}

if (formOrden) {
  formOrden.addEventListener('submit', function (evento) {
    evento.preventDefault();

    const seleccionDomiciliario = selectOrdDomiciliario?.value || '';
    const esRetiroSede = seleccionDomiciliario === VALOR_RETIRO_EN_SEDE;

    const clienteNombre = String(document.getElementById('ordClienteNombre')?.value || '').trim();
    const clienteCedula = String(document.getElementById('ordClienteCedula')?.value || '').trim();
    const clienteTelefono = String(document.getElementById('ordClienteTelefono')?.value || '').trim();
    let clienteUbicacion = String(document.getElementById('ordClienteUbicacion')?.value || '').trim();
    const tasaDia = Number(String(inputOrdTasaDia?.value || '').replace(',', '.').trim());

    if (esRetiroSede && !clienteUbicacion) {
      clienteUbicacion = 'Retiro en Sede';
    }

    if (!clienteNombre || !clienteCedula || !clienteTelefono || !clienteUbicacion) {
      alert('Completa todos los datos del cliente y dirección o modalidad de entrega.');
      return;
    }
    if (!seleccionDomiciliario) {
      alert('Selecciona un domiciliario o marca "Retiro en Sede".');
      return;
    }
    if (!Number.isFinite(tasaDia) || tasaDia <= 0) {
      alert('Ingresa una tasa del día válida mayor a 0.');
      return;
    }
    if (itemsOrdenActual.length === 0) {
      alert('Agrega al menos un producto al manifiesto de carga.');
      return;
    }

    let domiciliarioIdFinal = '';
    let domiciliarioNombreFinal = '';
    let notaMovimientoDespacho = '';

    if (esRetiroSede) {
      domiciliarioIdFinal = VALOR_RETIRO_EN_SEDE;
      domiciliarioNombreFinal = ETIQUETA_RETIRO_EN_SEDE;
      notaMovimientoDespacho = 'Despacho por Retiro en Sede';
    } else {
      const listaDom = Array.isArray(window.domiciliarios)
        ? window.domiciliarios
        : (typeof domiciliarios !== 'undefined' ? domiciliarios : []);
      const domElegido = listaDom.find(d => String(d.id) === String(seleccionDomiciliario));
      if (!domElegido) {
        alert('El domiciliario seleccionado no existe.');
        return;
      }
      domiciliarioIdFinal = String(domElegido.id);
      domiciliarioNombreFinal = domElegido.nombre;
      notaMovimientoDespacho = `Despacho — Domiciliario: ${domElegido.nombre}`;
    }

    const listaProd = Array.isArray(window.productos)
      ? window.productos
      : (typeof productos !== 'undefined' ? productos : []);

    for (const item of itemsOrdenActual) {
      const prodReal = listaProd.find(p => String(p.id) === String(item.productoId));
      if (!prodReal || Number(prodReal.stock || 0) < item.cantidad) {
        alert(`Stock insuficiente para "${item.nombre}" al momento de crear la orden.`);
        return;
      }
    }

    const codigoOrden = generarCodigoOrden();
    const fechaActual = new Date().toLocaleString();

    itemsOrdenActual.forEach(function (item) {
      const prodReal = listaProd.find(p => String(p.id) === String(item.productoId));
      prodReal.stock = Number(prodReal.stock || 0) - Number(item.cantidad || 0);
      if (!item.proveedor && prodReal.proveedor) {
        item.proveedor = prodReal.proveedor;
      }

      if (Array.isArray(window.movimientos)) {
        window.movimientos.unshift({
          fecha: fechaActual,
          producto: `${item.nombre} [${item.codigoId}]`,
          tipo: 'SALIDA',
          cantidad: Number(item.cantidad || 0),
          nota: `${codigoOrden} — ${notaMovimientoDespacho}`
        });
      }
    });

    const totalOrdenUsd = Number(
      itemsOrdenActual.reduce((sum, it) => sum + Number(it.cantidad) * Number(it.precioUnitario), 0).toFixed(2)
    );

    const nuevaOrden = {
      id: 'ord_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      codigo: codigoOrden,
      fecha: fechaActual,
      clienteNombre,
      clienteCedula,
      clienteTelefono,
      clienteUbicacion,
      domiciliarioId: domiciliarioIdFinal,
      domiciliarioNombre: domiciliarioNombreFinal,
      tasaDia: Number(tasaDia.toFixed(2)),
      items: itemsOrdenActual.map(it => ({
        ...it,
        subtotal: Number((it.cantidad * it.precioUnitario).toFixed(2))
      })),
      total: totalOrdenUsd,
      estado: 'En Ruta',
      motivoCancelacion: '',
      metodoPago: '',
      tasaAplicada: 0,
      montoRecaudadoBs: 0,
      montoRecaudadoUsd: 0,
      comprobanteImg: '',
      fechaEntrega: ''
    };

    ordenes.unshift(nuevaOrden);
    window.ordenes = ordenes;

    if (typeof guardarTodo === 'function') {
      guardarTodo();
    }
    guardarOrdenesEnStorage();
    limpiarFormularioOrden();
    alternarPanelCrearOrden(false);
    refrescarModuloOrdenes();

    if (typeof window.refrescarModuloClientes === 'function') {
      window.refrescarModuloClientes();
    }
    if (typeof window.refrescarModuloAdmin === 'function') {
      window.refrescarModuloAdmin();
    }
  });
}

// PANEL DE CANCELACIÓN CON MOTIVO Y DEVOLUCIÓN AUTOMÁTICA DE STOCK
function abrirPanelCancelarOrden(idOrden) {
  const ord = ordenes.find(o => String(o.id) === String(idOrden));
  if (!ord || ord.estado !== 'En Ruta' || !panelCancelarOrden) return;

  cerrarPanelEntregarOrden();
  if (inputCancelarOrdenId) inputCancelarOrdenId.value = ord.id;
  if (spanCancelarCodigoOrden) spanCancelarCodigoOrden.textContent = ord.codigo;
  if (inputMotivoCancelacion) inputMotivoCancelacion.value = '';
  panelCancelarOrden.style.display = 'block';
  inputMotivoCancelacion?.focus();
  panelCancelarOrden.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function cerrarPanelCancelarOrden() {
  if (!panelCancelarOrden) return;
  panelCancelarOrden.style.display = 'none';
  if (inputCancelarOrdenId) inputCancelarOrdenId.value = '';
  if (inputMotivoCancelacion) inputMotivoCancelacion.value = '';
}

if (btnCerrarPanelCancelar) {
  btnCerrarPanelCancelar.addEventListener('click', cerrarPanelCancelarOrden);
}

if (btnConfirmarCancelarOrden) {
  btnConfirmarCancelarOrden.addEventListener('click', function () {
    const idOrden = inputCancelarOrdenId?.value || '';
    const motivo = String(inputMotivoCancelacion?.value || '').trim();
    const ord = ordenes.find(o => String(o.id) === String(idOrden));
    if (!ord || ord.estado !== 'En Ruta') return;

    if (!motivo) {
      alert('Debes indicar el motivo de cancelación.');
      inputMotivoCancelacion?.focus();
      return;
    }

    const listaProd = Array.isArray(window.productos)
      ? window.productos
      : (typeof productos !== 'undefined' ? productos : []);
    const fechaCancel = new Date().toLocaleString();

    (ord.items || []).forEach(function (item) {
      const prodReal = listaProd.find(p => String(p.id) === String(item.productoId));
      if (prodReal) {
        prodReal.stock = Number(prodReal.stock || 0) + Number(item.cantidad || 0);
      }
      if (Array.isArray(window.movimientos)) {
        window.movimientos.unshift({
          fecha: fechaCancel,
          producto: `${item.nombre} [${item.codigoId}]`,
          tipo: 'ENTRADA',
          cantidad: Number(item.cantidad || 0),
          nota: `Devolución por cancelación ${ord.codigo}: ${motivo}`
        });
      }
    });

    ord.estado = 'Cancelada';
    ord.motivoCancelacion = motivo;

    if (typeof guardarTodo === 'function') {
      guardarTodo();
    }
    guardarOrdenesEnStorage();
    cerrarPanelCancelarOrden();
    refrescarModuloOrdenes();

    if (typeof window.refrescarModuloAdmin === 'function') {
      window.refrescarModuloAdmin();
    }
  });
}

// PANEL DE ENTREGA CON MÉTODO DE PAGO, TASA, BOLÍVARES Y COMPROBANTE
function actualizarAyudaEquivalenciaBolivares() {
  if (!elAyudaEquivalenciaBs) return;
  const tasa = Number(String(inputTasaPagoOrden?.value || '').replace(',', '.').trim());
  const bs = Number(String(inputMontoBolivaresOrden?.value || '').replace(',', '.').trim());

  if (Number.isFinite(tasa) && tasa > 0 && Number.isFinite(bs) && bs > 0) {
    const eqUsd = bs / tasa;
    elAyudaEquivalenciaBs.textContent = `Equivalencia aproximada: $${eqUsd.toFixed(2)} USD a ${tasa.toFixed(2)} Bs/$.`;
  } else {
    elAyudaEquivalenciaBs.textContent = '';
  }
}

function alternarCamposPagoBolivares() {
  const metodo = selectMetodoPagoOrden?.value || '';
  const esBolivares = metodo && !METODOS_PAGO_DIVISAS.includes(metodo);

  if (bloquePagoBolivares) {
    bloquePagoBolivares.style.display = esBolivares ? 'block' : 'none';
  }

  if (esBolivares) {
    const idOrd = inputEntregarOrdenId?.value || '';
    const ord = ordenes.find(o => String(o.id) === String(idOrd));
    const tasaRef = Number(localStorage.getItem('app_tasa_cambio'));
    const tasaSugerida = Number(ord?.tasaDia) > 0
      ? Number(ord.tasaDia)
      : (Number.isFinite(tasaRef) && tasaRef > 0 ? tasaRef : 1);

    if (inputTasaPagoOrden && !inputTasaPagoOrden.value) {
      inputTasaPagoOrden.value = tasaSugerida.toFixed(2);
    }
    if (inputMontoBolivaresOrden && !inputMontoBolivaresOrden.value && ord) {
      inputMontoBolivaresOrden.value = (Number(ord.total || 0) * tasaSugerida).toFixed(2);
    }
    actualizarAyudaEquivalenciaBolivares();
  }
}

if (selectMetodoPagoOrden) {
  selectMetodoPagoOrden.addEventListener('change', alternarCamposPagoBolivares);
}
if (inputTasaPagoOrden) {
  inputTasaPagoOrden.addEventListener('input', actualizarAyudaEquivalenciaBolivares);
}
if (inputMontoBolivaresOrden) {
  inputMontoBolivaresOrden.addEventListener('input', actualizarAyudaEquivalenciaBolivares);
}

if (inputComprobanteOrden) {
  inputComprobanteOrden.addEventListener('change', function () {
    if (typeof leerImagenComoDataURL === 'function') {
      leerImagenComoDataURL(inputComprobanteOrden, previewComprobanteOrden, function (dataUrl) {
        comprobanteEntregaDataURL = dataUrl;
      });
    }
  });
}

function abrirPanelEntregarOrden(idOrden) {
  const ord = ordenes.find(o => String(o.id) === String(idOrden));
  if (!ord || ord.estado !== 'En Ruta' || !panelEntregarOrden) return;

  cerrarPanelCancelarOrden();
  comprobanteEntregaDataURL = '';
  if (inputEntregarOrdenId) inputEntregarOrdenId.value = ord.id;
  if (spanEntregarCodigoOrden) spanEntregarCodigoOrden.textContent = ord.codigo;
  if (elEntregarTotalBaseUsd) elEntregarTotalBaseUsd.textContent = `$${Number(ord.total || 0).toFixed(2)}`;
  if (selectMetodoPagoOrden) selectMetodoPagoOrden.value = '';
  if (inputTasaPagoOrden) inputTasaPagoOrden.value = '';
  if (inputMontoBolivaresOrden) inputMontoBolivaresOrden.value = '';
  if (inputComprobanteOrden) inputComprobanteOrden.value = '';
  if (previewComprobanteOrden) {
    previewComprobanteOrden.src = '';
    previewComprobanteOrden.style.display = 'none';
  }
  if (bloquePagoBolivares) bloquePagoBolivares.style.display = 'none';
  if (elAyudaEquivalenciaBs) elAyudaEquivalenciaBs.textContent = '';

  panelEntregarOrden.style.display = 'block';
  selectMetodoPagoOrden?.focus();
  panelEntregarOrden.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function cerrarPanelEntregarOrden() {
  if (!panelEntregarOrden) return;
  panelEntregarOrden.style.display = 'none';
  comprobanteEntregaDataURL = '';
  if (inputEntregarOrdenId) inputEntregarOrdenId.value = '';
}

if (btnCerrarPanelEntregar) {
  btnCerrarPanelEntregar.addEventListener('click', cerrarPanelEntregarOrden);
}

if (btnConfirmarEntregarOrden) {
  btnConfirmarEntregarOrden.addEventListener('click', function () {
    const idOrden = inputEntregarOrdenId?.value || '';
    const metodoPago = selectMetodoPagoOrden?.value || '';
    const ord = ordenes.find(o => String(o.id) === String(idOrden));
    if (!ord || ord.estado !== 'En Ruta') return;

    if (!metodoPago) {
      alert('Selecciona el método de pago recaudado.');
      return;
    }

    const esDivisa = METODOS_PAGO_DIVISAS.includes(metodoPago);
    let tasaAplicada = 0;
    let montoRecaudadoBs = 0;
    let montoRecaudadoUsd = 0;

    if (esDivisa) {
      montoRecaudadoUsd = Number(ord.total || 0);
    } else {
      tasaAplicada = Number(String(inputTasaPagoOrden?.value || '').replace(',', '.').trim());
      montoRecaudadoBs = Number(String(inputMontoBolivaresOrden?.value || '').replace(',', '.').trim());

      if (!Number.isFinite(tasaAplicada) || tasaAplicada <= 0) {
        alert('Ingresa una tasa de cambio válida mayor a 0.');
        return;
      }
      if (!Number.isFinite(montoRecaudadoBs) || montoRecaudadoBs <= 0) {
        alert('Ingresa el monto recaudado en Bolívares mayor a 0.');
        return;
      }
      montoRecaudadoUsd = Number((montoRecaudadoBs / tasaAplicada).toFixed(2));
    }

    ord.estado = 'Entregada';
    ord.metodoPago = metodoPago;
    ord.tasaAplicada = Number(tasaAplicada.toFixed(2));
    ord.montoRecaudadoBs = Number(montoRecaudadoBs.toFixed(2));
    ord.montoRecaudadoUsd = montoRecaudadoUsd;
    ord.comprobanteImg = comprobanteEntregaDataURL || '';
    ord.fechaEntrega = new Date().toLocaleString();

    guardarOrdenesEnStorage();
    cerrarPanelEntregarOrden();
    refrescarModuloOrdenes();

    if (typeof window.refrescarModuloDashboard === 'function') {
      window.refrescarModuloDashboard();
    }
    if (typeof window.refrescarModuloClientes === 'function') {
      window.refrescarModuloClientes();
    }
  });
}

// RENDERIZADO, FILTROS POR ESTADO, DOMICILIARIO Y PROVEEDOR, Y BÚSQUEDA EN HISTORIAL
function renderizarHistorialOrdenes() {
  if (!tablaHistorialOrdenes) return;
  const consulta = String(inputBuscarOrden?.value || '').trim().toLowerCase();
  const estadoSeleccionado = selectFiltroEstadoOrden?.value || 'todas';
  const domiciliarioSeleccionado = selectFiltroDomiciliarioOrden?.value || 'todos';
  const proveedorSeleccionado = selectFiltroProveedorOrden?.value || 'todos';
  const listaProd = Array.isArray(window.productos)
    ? window.productos
    : (JSON.parse(localStorage.getItem('app_productos')) || []);

  tablaHistorialOrdenes.innerHTML = '';

  const filtradas = ordenes.filter(function (ord) {
    if (estadoSeleccionado !== 'todas' && String(ord.estado || '') !== estadoSeleccionado) {
      return false;
    }

    if (domiciliarioSeleccionado !== 'todos') {
      const esSedeOrden =
        ord.domiciliarioId === VALOR_RETIRO_EN_SEDE ||
        ord.domiciliarioNombre === ETIQUETA_RETIRO_EN_SEDE;

      if (domiciliarioSeleccionado === VALOR_RETIRO_EN_SEDE) {
        if (!esSedeOrden) return false;
      } else {
        const coincideId = String(ord.domiciliarioId || '') === domiciliarioSeleccionado;
        const coincideNombre = String(ord.domiciliarioNombre || '') === domiciliarioSeleccionado;
        if (!coincideId && !coincideNombre) return false;
      }
    }

    if (proveedorSeleccionado !== 'todos') {
      const tieneProveedor = (ord.items || []).some(function (item) {
        const provItem = obtenerProveedorDeItemOrden(item, listaProd).toLowerCase();
        return provItem === proveedorSeleccionado;
      });
      if (!tieneProveedor) return false;
    }

    if (!consulta) return true;
    const productosTexto = (ord.items || [])
      .map(i => `${i.codigoId} ${i.nombre} ${obtenerProveedorDeItemOrden(i, listaProd)}`)
      .join(' ');
    const textoBuscable = [
      ord.codigo,
      ord.estado,
      ord.clienteNombre,
      ord.clienteCedula,
      ord.clienteTelefono,
      ord.clienteUbicacion,
      ord.domiciliarioNombre,
      ord.metodoPago,
      productosTexto
    ]
      .join(' ')
      .toLowerCase();
    return textoBuscable.includes(consulta);
  });

  if (filtradas.length === 0) {
    tablaHistorialOrdenes.innerHTML =
      '<tr><td colspan="7" style="text-align:center;color:#94a3b8;">No hay órdenes que coincidan con el filtro o búsqueda.</td></tr>';
    return;
  }

  filtradas.forEach(function (ord) {
    const fila = document.createElement('tr');

    const detalleProd = (ord.items || [])
      .map(i => `• [${i.codigoId}] ${i.nombre} x${i.cantidad} ($${Number(i.subtotal || i.cantidad * i.precioUnitario).toFixed(2)})`)
      .join('<br>');

    let claseEstado = 'badge-en-ruta';
    if (ord.estado === 'Entregada') claseEstado = 'badge-estado entregada';
    else if (ord.estado === 'Cancelada') claseEstado = 'badge-estado cancelada';

    let infoPago = '';
    if (ord.estado === 'Entregada' && ord.metodoPago) {
      const esDiv = METODOS_PAGO_DIVISAS.includes(ord.metodoPago);
      infoPago = esDiv
        ? `<br><small style="color:#86efac;">Pago: ${ord.metodoPago} ($${Number(ord.montoRecaudadoUsd || ord.total || 0).toFixed(2)})</small>`
        : `<br><small style="color:#93c5fd;">Pago: ${ord.metodoPago} (${Number(ord.montoRecaudadoBs || 0).toFixed(2)} Bs @ ${Number(ord.tasaAplicada || 0).toFixed(2)})</small>`;
    }

    const motivoHtml = ord.estado === 'Cancelada' && ord.motivoCancelacion
      ? `<span class="texto-motivo-cancelacion">Motivo: ${ord.motivoCancelacion}</span>`
      : '';

    fila.innerHTML = `
      <td><strong>${ord.codigo}</strong><br><small style="color:#94a3b8;">${ord.fecha}</small></td>
      <td><strong>${ord.clienteNombre}</strong> (${ord.clienteCedula})<br><small style="color:#a5b4fc;">Tel: ${ord.clienteTelefono}</small><br><small style="color:#cbd5e1;">${ord.clienteUbicacion}</small></td>
      <td>${ord.domiciliarioNombre}<br><small style="color:#94a3b8;">Tasa: ${Number(ord.tasaDia || 0).toFixed(2)} Bs/$</small></td>
      <td>${detalleProd || '-'}</td>
      <td><span class="${claseEstado}">${ord.estado}</span>${infoPago}${motivoHtml}</td>
      <td><strong>$${Number(ord.total || 0).toFixed(2)}</strong></td>
    `;

    const tdAcciones = document.createElement('td');

    // 1) Botón Relación de Despacho (descarga directa .pdf)
    const btnDespacho = document.createElement('button');
    btnDespacho.type = 'button';
    btnDespacho.className = 'btn-pdf';
    btnDespacho.textContent = '📋 Relación de Despacho';
    btnDespacho.addEventListener('click', function () {
      if (typeof window.descargarRelacionDespachoPDF === 'function') {
        window.descargarRelacionDespachoPDF([ord], `Orden ${ord.codigo}`);
      } else {
        alert('No está disponible el generador PDF de Relación de Despacho.');
      }
    });

    // 2) Botón Factura (descarga directa .pdf)
    const btnFactura = document.createElement('button');
    btnFactura.type = 'button';
    btnFactura.className = 'btn-pdf';
    btnFactura.textContent = '🧾 Factura';
    btnFactura.addEventListener('click', function () {
      if (typeof window.descargarFacturaPDF === 'function') {
        window.descargarFacturaPDF(ord.id);
      } else {
        alert('No está disponible el generador PDF de Factura.');
      }
    });

    // 3) Botón Guía (descarga directa .pdf)
    const btnGuia = document.createElement('button');
    btnGuia.type = 'button';
    btnGuia.className = 'btn-pdf';
    btnGuia.textContent = '🚚 Guía';
    btnGuia.addEventListener('click', function () {
      if (typeof window.descargarGuiaEntregaPDF === 'function') {
        window.descargarGuiaEntregaPDF(ord.id);
      } else {
        alert('No está disponible el generador PDF de Guía.');
      }
    });

    tdAcciones.appendChild(btnDespacho);
    tdAcciones.appendChild(btnFactura);
    tdAcciones.appendChild(btnGuia);

    if (ord.estado === 'En Ruta') {
      const btnEntregar = document.createElement('button');
      btnEntregar.type = 'button';
      btnEntregar.className = 'btn-accion';
      btnEntregar.style.marginTop = '4px';
      btnEntregar.style.padding = '6px 10px';
      btnEntregar.style.fontSize = '12px';
      btnEntregar.textContent = '✅ Entregar';
      btnEntregar.addEventListener('click', function () {
        abrirPanelEntregarOrden(ord.id);
      });

      const btnCancelar = document.createElement('button');
      btnCancelar.type = 'button';
      btnCancelar.className = 'btn-eliminar';
      btnCancelar.textContent = '❌ Cancelar';
      btnCancelar.addEventListener('click', function () {
        abrirPanelCancelarOrden(ord.id);
      });

      tdAcciones.appendChild(btnEntregar);
      tdAcciones.appendChild(btnCancelar);
    }

    fila.appendChild(tdAcciones);
    tablaHistorialOrdenes.appendChild(fila);
  });
}

if (inputBuscarOrden) {
  inputBuscarOrden.addEventListener('input', renderizarHistorialOrdenes);
}

if (selectFiltroEstadoOrden) {
  selectFiltroEstadoOrden.addEventListener('change', renderizarHistorialOrdenes);
}

if (selectFiltroDomiciliarioOrden) {
  selectFiltroDomiciliarioOrden.addEventListener('change', renderizarHistorialOrdenes);
}

if (selectFiltroProveedorOrden) {
  selectFiltroProveedorOrden.addEventListener('change', renderizarHistorialOrdenes);
}

function refrescarModuloOrdenes() {
  ordenes = JSON.parse(localStorage.getItem(CLAVE_ORDENES)) || ordenes;
  window.ordenes = ordenes;
  poblarSelectDomiciliariosOrden();
  poblarFiltroDomiciliariosHistorial();
  poblarFiltroProveedoresHistorial();
  poblarSelectProductosOrden('', false);
  renderizarHistorialOrdenes();
}

window.refrescarModuloOrdenes = refrescarModuloOrdenes;
refrescarModuloOrdenes();