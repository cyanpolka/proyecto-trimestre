// ============================================================================
// MÓDULO DE INVENTARIO: js/inventario/inventario.js
// Controla submenú lateral, sub-vistas (Productos / Editor / Proveedores),
// registro de productos y movimientos, edición de precios, buscador,
// filtros y exportación a PDF del stock listado.
// ============================================================================

{
  // Claves en localStorage para persistir productos y movimientos de inventario
  const CLAVE_PRODUCTOS_INV = 'app_productos';
  const CLAVE_MOVIMIENTOS_INV = 'app_movimientos';

  // Referencias a elementos de navegación y sub-vistas de inventario
  const btnToggleSubmenuInv = document.getElementById('btnToggleSubmenuInv');
  const submenuInventario = document.getElementById('submenuInventario');
  const btnInvProductos = document.getElementById('btnInvProductos');
  const btnInvEditor = document.getElementById('btnInvEditor');
  const btnSubmenuProveedores = document.getElementById('btnSubmenuProveedores');

  const vistaInvProductos = document.getElementById('vistaInvProductos');
  const vistaInvEditor = document.getElementById('vistaInvEditor');
  const vistaInvProveedores = document.getElementById('vistaInvProveedores');
  const btnIrRegistrarProducto = document.getElementById('btnIrRegistrarProducto');
  const btnDescargarInventarioPDF = document.getElementById('btnDescargarInventarioPDF');

  // Referencias a filtros, formularios y panel de edición de precio
  const inputBuscarInv = document.getElementById('buscarInvProducto');
  const selectFiltroInvEstado = document.getElementById('filtroInvEstado');

  const formProducto = document.getElementById('formProducto');
  const formMovimiento = document.getElementById('formMovimiento');
  const selectMovProducto = document.getElementById('movProducto');
  const tablaMovimientos = document.getElementById('tablaMovimientos');

  const panelEditarPrecio = document.getElementById('panelEditarPrecio');
  const tituloEditarPrecio = document.getElementById('tituloEditarPrecio');
  const inputEditPrecioProdId = document.getElementById('editPrecioProdId');
  const inputNuevoPrecio = document.getElementById('inputNuevoPrecio');
  const btnGuardarNuevoPrecio = document.getElementById('btnGuardarNuevoPrecio');
  const btnCancelarNuevoPrecio = document.getElementById('btnCancelarNuevoPrecio');

  let subvistaActiva = 'productos';

  /**
   * Lee y normaliza un arreglo desde localStorage de forma segura.
   * @param {string} clave
   * @returns {Array<Object>}
   */
  function leerArregloStorage(clave) {
    try {
      const raw = localStorage.getItem(clave);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  // Inicializa productos y movimientos desde almacenamiento o memoria global
  let productos = Array.isArray(window.productos)
    ? window.productos
    : leerArregloStorage(CLAVE_PRODUCTOS_INV);

  let movimientos = Array.isArray(window.movimientos)
    ? window.movimientos
    : leerArregloStorage(CLAVE_MOVIMIENTOS_INV);

  window.productos = productos;
  window.movimientos = movimientos;

  /**
   * Guarda productos y movimientos en localStorage y sincroniza referencias globales.
   */
  function guardarTodo() {
    productos = Array.isArray(window.productos) ? window.productos : productos;
    movimientos = Array.isArray(window.movimientos) ? window.movimientos : movimientos;

    window.productos = productos;
    window.movimientos = movimientos;

    try {
      localStorage.setItem(CLAVE_PRODUCTOS_INV, JSON.stringify(productos));
      localStorage.setItem(CLAVE_MOVIMIENTOS_INV, JSON.stringify(movimientos));
    } catch (_) {
      alert('No se pudieron guardar los cambios del inventario en localStorage.');
    }

    if (typeof window.refrescarModuloAdmin === 'function') {
      window.refrescarModuloAdmin();
    }
  }

  /**
   * Abre, cierra o alterna el submenú desplegable de Inventario en la barra lateral.
   * @param {boolean} [forzarEstado]
   */
  function alternarSubmenuInventario(forzarEstado) {
    if (!submenuInventario || !btnToggleSubmenuInv) return;

    const debeAbrir = typeof forzarEstado === 'boolean'
      ? forzarEstado
      : !submenuInventario.classList.contains('abierto');

    submenuInventario.classList.toggle('abierto', debeAbrir);
    btnToggleSubmenuInv.setAttribute('aria-expanded', String(debeAbrir));
  }

  /**
   * Muestra la sub-vista solicitada dentro de #secInventario y sincroniza botones.
   * @param {'productos'|'editor'|'proveedores'} nombreSubvista
   * @param {boolean} [enfocarRegistro=false]
   */
  function mostrarSubvistaInventario(nombreSubvista, enfocarRegistro = false) {
    let destino = 'productos';
    if (nombreSubvista === 'editor') destino = 'editor';
    if (nombreSubvista === 'proveedores') destino = 'proveedores';
    subvistaActiva = destino;

    if (vistaInvProductos) {
      vistaInvProductos.style.display = subvistaActiva === 'productos' ? 'block' : 'none';
    }
    if (vistaInvEditor) {
      vistaInvEditor.style.display = subvistaActiva === 'editor' ? 'block' : 'none';
    }
    if (vistaInvProveedores) {
      vistaInvProveedores.style.display = subvistaActiva === 'proveedores' ? 'block' : 'none';
    }

    if (subvistaActiva !== 'productos') {
      cerrarEditorPrecioProducto();
    }

    if (btnInvProductos) {
      btnInvProductos.classList.toggle('activa', subvistaActiva === 'productos');
    }
    if (btnInvEditor) {
      btnInvEditor.classList.toggle('activa', subvistaActiva === 'editor');
    }
    if (btnSubmenuProveedores) {
      btnSubmenuProveedores.classList.toggle('activa', subvistaActiva === 'proveedores');
    }

    if (subvistaActiva === 'editor') {
      poblarSelectorMovimientos();
      renderizarHistorialMovimientos();
      if (enfocarRegistro) {
        const campoCodigo = document.getElementById('prodCodigoId');
        if (campoCodigo) campoCodigo.focus();
      }
    }

    if (subvistaActiva === 'proveedores' && typeof window.refrescarModuloProveedores === 'function') {
      window.refrescarModuloProveedores();
    }
  }

  /**
   * Rellena el selector de productos del formulario de entradas y salidas.
   */
  function poblarSelectorMovimientos() {
    if (!selectMovProducto) return;
    const valorPrevio = selectMovProducto.value;
    selectMovProducto.innerHTML = '';

    if (productos.length === 0) {
      const optVacio = document.createElement('option');
      optVacio.value = '';
      optVacio.textContent = 'Primero agrega un producto...';
      selectMovProducto.appendChild(optVacio);
      return;
    }

    const optDefault = document.createElement('option');
    optDefault.value = '';
    optDefault.textContent = '-- Selecciona un producto --';
    selectMovProducto.appendChild(optDefault);

    productos.forEach(function (prod) {
      const opt = document.createElement('option');
      opt.value = String(prod.id);
      opt.textContent = `[${prod.codigoId}] ${prod.nombre} (Stock: ${Number(prod.stock || 0)})`;
      selectMovProducto.appendChild(opt);
    });

    if (valorPrevio) {
      selectMovProducto.value = valorPrevio;
    }
  }

  /**
   * Renderiza la tabla del historial de entradas y salidas de inventario.
   */
  function renderizarHistorialMovimientos() {
    movimientos = Array.isArray(window.movimientos) ? window.movimientos : movimientos;
    window.movimientos = movimientos;

    if (!tablaMovimientos) return;
    tablaMovimientos.innerHTML = '';

    if (movimientos.length === 0) {
      const filaVacia = document.createElement('tr');
      filaVacia.innerHTML = '<td colspan="5" style="text-align:center;color:#94a3b8;">No hay movimientos registrados todavía.</td>';
      tablaMovimientos.appendChild(filaVacia);
      return;
    }

    movimientos.forEach(function (mov) {
      const fila = document.createElement('tr');
      const esEntrada = String(mov.tipo || '').toUpperCase() === 'ENTRADA';
      const claseTipo = esEntrada ? 'entrada' : 'salida';
      const signo = esEntrada ? '+' : '-';

      fila.innerHTML = `
        <td>${mov.fecha || '-'}</td>
        <td><strong>${mov.producto || '-'}</strong></td>
        <td><span class="${claseTipo}">${mov.tipo || '-'}</span></td>
        <td><strong>${signo}${Number(mov.cantidad || 0)}</strong></td>
        <td>${mov.nota || '-'}</td>
      `;
      tablaMovimientos.appendChild(fila);
    });
  }

  /**
   * Sincroniza el selector y la tabla de movimientos con el estado actual.
   */
  function sincronizarMovimientosInventario() {
    poblarSelectorMovimientos();
    renderizarHistorialMovimientos();
  }

  /**
   * Abre el panel de edición rápida de precio para un producto.
   * @param {string|number} idProducto
   */
  function abrirEditorPrecioProducto(idProducto) {
    const prod = productos.find(p => String(p.id) === String(idProducto));
    if (!prod || !panelEditarPrecio) return;

    if (inputEditPrecioProdId) inputEditPrecioProdId.value = String(prod.id);
    if (tituloEditarPrecio) {
      tituloEditarPrecio.textContent = `Editar Precio — [${prod.codigoId}] ${prod.nombre}`;
    }
    if (inputNuevoPrecio) {
      inputNuevoPrecio.value = Number(prod.precio || 0).toFixed(2);
    }

    panelEditarPrecio.classList.add('visible');
    inputNuevoPrecio?.focus();
  }

  /**
   * Cierra y limpia el panel de edición de precio.
   */
  function cerrarEditorPrecioProducto() {
    if (!panelEditarPrecio) return;
    panelEditarPrecio.classList.remove('visible');
    if (inputEditPrecioProdId) inputEditPrecioProdId.value = '';
    if (inputNuevoPrecio) inputNuevoPrecio.value = '';
  }

  if (btnGuardarNuevoPrecio) {
    btnGuardarNuevoPrecio.addEventListener('click', function () {
      const idObjetivo = inputEditPrecioProdId?.value || '';
      const nuevoPrecio = Number(String(inputNuevoPrecio?.value || '').replace(',', '.').trim());

      if (!Number.isFinite(nuevoPrecio) || nuevoPrecio < 0) {
        alert('Ingresa un precio unitario válido (0 o mayor).');
        return;
      }

      const prod = productos.find(p => String(p.id) === String(idObjetivo));
      if (!prod) return;

      prod.precio = Number(nuevoPrecio.toFixed(2));
      guardarTodo();
      cerrarEditorPrecioProducto();
      renderizarInventario();
      if (typeof window.refrescarModuloOrdenes === 'function') {
        window.refrescarModuloOrdenes();
      }
    });
  }

  if (btnCancelarNuevoPrecio) {
    btnCancelarNuevoPrecio.addEventListener('click', cerrarEditorPrecioProducto);
  }

  // Registra un nuevo producto desde #formProducto y persiste en localStorage
  if (formProducto) {
    formProducto.addEventListener('submit', function (evento) {
      evento.preventDefault();

      const codigoId = String(document.getElementById('prodCodigoId')?.value || '').trim();
      const nombre = String(document.getElementById('prodNombre')?.value || '').trim();
      const proveedor = String(document.getElementById('prodProveedor')?.value || '').trim();
      const precio = Number(String(document.getElementById('prodPrecio')?.value || '0').replace(',', '.').trim());
      const stockInicial = parseInt(document.getElementById('prodStockInicial')?.value || '0', 10);
      const nota = String(document.getElementById('prodNota')?.value || '').trim();
      const notasMalEstado = String(document.getElementById('prodNotasMalEstado')?.value || '').trim();

      if (!codigoId || !nombre || !proveedor) {
        alert('Completa el ID, nombre y proveedor del producto.');
        return;
      }

      const codigoRepetido = productos.some(
        p => String(p.codigoId || '').trim().toLowerCase() === codigoId.toLowerCase()
      );
      if (codigoRepetido) {
        alert(`Ya existe un producto registrado con el ID "${codigoId}".`);
        return;
      }

      if (!Number.isFinite(precio) || precio < 0) {
        alert('Ingresa un precio unitario válido (0 o mayor).');
        return;
      }

      if (!Number.isFinite(stockInicial) || stockInicial < 0) {
        alert('El stock inicial debe ser 0 o mayor.');
        return;
      }

      const fechaActual = new Date().toLocaleString();
      const nuevoProducto = {
        id: 'prod_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        codigoId,
        nombre,
        proveedor,
        precio: Number(precio.toFixed(2)),
        stock: stockInicial,
        nota: nota || '-',
        notasMalEstado: notasMalEstado || 'Ninguna',
        fechaRegistro: fechaActual
      };

      productos.unshift(nuevoProducto);
      window.productos = productos;

      if (stockInicial > 0) {
        movimientos.unshift({
          fecha: fechaActual,
          producto: `${nombre} [${codigoId}]`,
          tipo: 'ENTRADA',
          cantidad: stockInicial,
          nota: `Stock inicial al registrar producto (Prov: ${proveedor})`
        });
        window.movimientos = movimientos;
      }

      guardarTodo();
      formProducto.reset();
      document.getElementById('prodPrecio').value = '0.00';
      document.getElementById('prodStockInicial').value = '0';

      renderizarInventario();
      if (typeof window.refrescarModuloOrdenes === 'function') {
        window.refrescarModuloOrdenes();
      }
      mostrarSubvistaInventario('productos', false);
      alert(`✅ Producto "${nombre}" [${codigoId}] agregado al inventario.`);
    });
  }

  // Registra entradas o salidas manuales desde #formMovimiento y actualiza el stock
  if (formMovimiento) {
    formMovimiento.addEventListener('submit', function (evento) {
      evento.preventDefault();

      const idProducto = selectMovProducto?.value || '';
      const tipo = String(document.getElementById('movTipo')?.value || 'ENTRADA').toUpperCase();
      const cantidad = parseInt(document.getElementById('movCantidad')?.value || '0', 10);
      const notaMov = String(document.getElementById('movNota')?.value || '').trim();

      const prod = productos.find(p => String(p.id) === String(idProducto));
      if (!prod) {
        alert('Selecciona un producto válido para registrar el movimiento.');
        return;
      }

      if (!Number.isFinite(cantidad) || cantidad < 1) {
        alert('La cantidad debe ser al menos 1 unidad.');
        return;
      }

      const stockActual = Number(prod.stock || 0);
      if (tipo === 'SALIDA' && cantidad > stockActual) {
        alert(`No puedes registrar una salida de ${cantidad} unidades. Stock disponible: ${stockActual}.`);
        return;
      }

      prod.stock = tipo === 'ENTRADA' ? stockActual + cantidad : stockActual - cantidad;

      movimientos.unshift({
        fecha: new Date().toLocaleString(),
        producto: `${prod.nombre} [${prod.codigoId}]`,
        tipo,
        cantidad,
        nota: notaMov || (tipo === 'ENTRADA' ? 'Entrada manual de inventario' : 'Salida manual de inventario')
      });
      window.movimientos = movimientos;

      guardarTodo();
      formMovimiento.reset();
      document.getElementById('movCantidad').value = '';
      renderizarInventario();
      if (typeof window.refrescarModuloOrdenes === 'function') {
        window.refrescarModuloOrdenes();
      }
      alert(`✅ Movimiento de ${tipo} (${cantidad} und.) registrado para "${prod.nombre}".`);
    });
  }

  /**
   * Filtra los productos del inventario por texto y estado de stock.
   * @param {string} textoBusqueda
   * @param {string} estadoStock
   * @returns {Array<Object>}
   */
  function filtrarProductosInventario(textoBusqueda, estadoStock) {
    const consulta = String(textoBusqueda || '').trim().toLowerCase();
    const estado = estadoStock || 'todos';
    const listaProductos = Array.isArray(window.productos) ? window.productos : productos;

    return listaProductos.filter(function (prod) {
      const stockActual = Number(prod.stock || 0);

      if (estado === 'disponibles' && stockActual <= 0) return false;
      if (estado === 'agotados' && stockActual > 0) return false;

      if (!consulta) return true;

      const textoBuscable = [
        prod.codigoId,
        prod.nombre,
        prod.proveedor,
        prod.nota,
        prod.notasMalEstado
      ]
        .join(' ')
        .toLowerCase();

      return textoBuscable.includes(consulta);
    });
  }

  /**
   * Renderiza la tabla de stock actual con los filtros activos y sincroniza movimientos.
   */
  function renderizarInventario() {
    productos = Array.isArray(window.productos) ? window.productos : productos;
    window.productos = productos;

    const tablaStockLocal = document.getElementById('tablaStock');
    if (!tablaStockLocal) return;

    const adminActivo = typeof window.esAdministrador === 'function' ? window.esAdministrador() : true;
    const textoActual = inputBuscarInv ? inputBuscarInv.value : '';
    const estadoActual = selectFiltroInvEstado ? selectFiltroInvEstado.value : 'todos';
    const productosFiltrados = filtrarProductosInventario(textoActual, estadoActual);

    tablaStockLocal.innerHTML = '';

    if (productosFiltrados.length === 0) {
      const filaVacia = document.createElement('tr');
      filaVacia.innerHTML = '<td colspan="8" style="text-align:center;color:#94a3b8;">No hay productos que coincidan con el filtro o búsqueda.</td>';
      tablaStockLocal.appendChild(filaVacia);
    } else {
      productosFiltrados.forEach(function (prod) {
        const fila = document.createElement('tr');
        const stockNum = Number(prod.stock || 0);
        const tieneMalEstado = prod.notasMalEstado && prod.notasMalEstado !== 'Ninguna';
        const contenidoMalEstado = tieneMalEstado
          ? `<span class="alerta-mal-estado">⚠️ ${prod.notasMalEstado}</span>`
          : 'Ninguna';

        const etiquetaEstadoStock = stockNum <= 0
          ? '<br><span class="alerta-mal-estado">Agotado</span>'
          : '<br><small style="color:#86efac;font-weight:bold;">Disponible</small>';

        fila.innerHTML = `
          <td><strong>${prod.codigoId}</strong></td>
          <td><strong>${prod.nombre}</strong></td>
          <td>${prod.proveedor}</td>
          <td><strong>$${Number(prod.precio || 0).toFixed(2)}</strong></td>
          <td><strong>${stockNum}</strong>${etiquetaEstadoStock}</td>
          <td>${prod.nota || '-'}</td>
          <td>${contenidoMalEstado}</td>
        `;

        const tdAcciones = document.createElement('td');
        if (adminActivo) {
          const btnPrecio = document.createElement('button');
          btnPrecio.type = 'button';
          btnPrecio.className = 'btn-editar';
          btnPrecio.textContent = '💲 Editar precio';
          btnPrecio.addEventListener('click', function () {
            abrirEditorPrecioProducto(prod.id);
          });
          tdAcciones.appendChild(btnPrecio);
        } else {
          tdAcciones.textContent = 'Solo lectura';
        }

        fila.appendChild(tdAcciones);
        tablaStockLocal.appendChild(fila);
      });
    }

    sincronizarMovimientosInventario();
  }

  if (btnToggleSubmenuInv) {
    btnToggleSubmenuInv.addEventListener('click', function (evento) {
      evento.preventDefault();
      alternarSubmenuInventario();
    });
  }

  if (btnInvProductos) {
    btnInvProductos.addEventListener('click', function () {
      const titulo = '📦 Inventario — Productos';
      if (typeof window.activarSeccion === 'function') {
        window.activarSeccion('secInventario', { titulo });
      }
      alternarSubmenuInventario(true);
      mostrarSubvistaInventario('productos', false);
      renderizarInventario();
      if (typeof window.cerrarMenuLateral === 'function') {
        window.cerrarMenuLateral();
      }
    });
  }

  if (btnInvEditor) {
    btnInvEditor.addEventListener('click', function () {
      const titulo = '🛠️ Inventario — Registrar y Movimientos';
      if (typeof window.activarSeccion === 'function') {
        window.activarSeccion('secInventario', { titulo });
      }
      alternarSubmenuInventario(true);
      mostrarSubvistaInventario('editor', false);
      if (typeof window.cerrarMenuLateral === 'function') {
        window.cerrarMenuLateral();
      }
    });
  }

  if (btnSubmenuProveedores) {
    btnSubmenuProveedores.addEventListener('click', function () {
      const titulo = '🏭 Inventario — Proveedores';
      if (typeof window.activarSeccion === 'function') {
        window.activarSeccion('secInventario', { titulo });
      }
      alternarSubmenuInventario(true);
      mostrarSubvistaInventario('proveedores', false);
      if (typeof window.cerrarMenuLateral === 'function') {
        window.cerrarMenuLateral();
      }
    });
  }

  if (btnIrRegistrarProducto) {
    btnIrRegistrarProducto.addEventListener('click', function () {
      const titulo = '🛠️ Inventario — Registrar y Movimientos';
      if (typeof window.activarSeccion === 'function') {
        window.activarSeccion('secInventario', { titulo });
      }
      alternarSubmenuInventario(true);
      mostrarSubvistaInventario('editor', true);
    });
  }

  if (btnDescargarInventarioPDF) {
    btnDescargarInventarioPDF.addEventListener('click', function () {
      const textoActual = inputBuscarInv ? inputBuscarInv.value : '';
      const estadoActual = selectFiltroInvEstado ? selectFiltroInvEstado.value : 'todos';
      const productosParaExportar = filtrarProductosInventario(textoActual, estadoActual);

      if (productosParaExportar.length === 0) {
        alert('No hay productos en la vista actual para descargar en PDF.');
        return;
      }

      if (typeof window.descargarPDFInventario === 'function') {
        window.descargarPDFInventario(productosParaExportar, {
          busqueda: textoActual,
          estado: estadoActual
        });
      } else {
        alert('No se cargó el módulo js/pdf-export.js.');
      }
    });
  }

  if (inputBuscarInv) {
    inputBuscarInv.addEventListener('input', renderizarInventario);
  }

  if (selectFiltroInvEstado) {
    selectFiltroInvEstado.addEventListener('change', renderizarInventario);
  }

  // Expone funciones de inventario y persistencia a otros módulos
  window.guardarTodo = guardarTodo;
  window.sincronizarMovimientosInventario = sincronizarMovimientosInventario;
  window.abrirEditorPrecioProducto = abrirEditorPrecioProducto;
  window.cerrarEditorPrecioProducto = cerrarEditorPrecioProducto;
  window.mostrarSubvistaInventario = mostrarSubvistaInventario;
  window.alternarSubmenuInventario = alternarSubmenuInventario;
  window.renderizarTablaStockInventario = renderizarInventario;

  mostrarSubvistaInventario('productos', false);
  renderizarInventario();
}