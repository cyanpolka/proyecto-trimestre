// ============================================================================
// MÓDULO DE INVENTARIO: inventario.js
// Controla submenú lateral, sub-vistas (Productos / Editor), buscador y filtros
// ============================================================================

const btnToggleSubmenuInv = document.getElementById('btnToggleSubmenuInv'); // Botón principal '📦 Ver Inventario' en la barra lateral
const submenuInventario = document.getElementById('submenuInventario'); // Contenedor desplegable de subopciones de inventario
const btnInvProductos = document.getElementById('btnInvProductos'); // Subbotón '📋 Productos'
const btnInvEditor = document.getElementById('btnInvEditor'); // Subbotón '🛠️ Registrar y Movimientos'

const vistaInvProductos = document.getElementById('vistaInvProductos'); // Contenedor de buscador, filtro de stock y tabla de productos
const vistaInvEditor = document.getElementById('vistaInvEditor'); // Contenedor de registro de producto y entradas/salidas
const btnIrRegistrarProducto = document.getElementById('btnIrRegistrarProducto'); // Botón '➕ Registrar Producto' dentro de Productos
const btnDescargarInventarioPDF = document.getElementById('btnDescargarInventarioPDF'); // Botón '📥 Descargar Inventario PDF'

const inputBuscarInvProducto = document.getElementById('buscarInvProducto'); // Campo de texto para buscar por ID, nombre, proveedor o notas
const selectFiltroInvEstado = document.getElementById('filtroInvEstado'); // Selector para filtrar por todos, disponibles o agotados

let subvistaInventarioActiva = 'productos'; // Guarda en memoria la sub-vista activa ('productos' o 'editor')

function alternarSubmenuInventario(forzarEstado) {
    if (!submenuInventario || !btnToggleSubmenuInv) return;

    const debeAbrir = typeof forzarEstado === 'boolean'
        ? forzarEstado
        : !submenuInventario.classList.contains('abierto');

    submenuInventario.classList.toggle('abierto', debeAbrir);
    btnToggleSubmenuInv.setAttribute('aria-expanded', String(debeAbrir));
}

function mostrarSubvistaInventario(nombreSubvista, enfocarRegistro) {
    subvistaInventarioActiva = nombreSubvista === 'editor' ? 'editor' : 'productos';

    if (vistaInvProductos) {
        vistaInvProductos.style.display = subvistaInventarioActiva === 'productos' ? 'block' : 'none';
    }

    if (vistaInvEditor) {
        vistaInvEditor.style.display = subvistaInventarioActiva === 'editor' ? 'block' : 'none';
    }

    if (subvistaInventarioActiva !== 'productos' && typeof cerrarEditorPrecioProducto === 'function') {
        cerrarEditorPrecioProducto();
    }

    if (btnInvProductos) {
        btnInvProductos.classList.toggle('activa', subvistaInventarioActiva === 'productos');
    }

    if (btnInvEditor) {
        btnInvEditor.classList.toggle('activa', subvistaInventarioActiva === 'editor');
    }

    if (subvistaInventarioActiva === 'editor' && enfocarRegistro) {
        const campoCodigo = document.getElementById('prodCodigoId');
        if (campoCodigo) campoCodigo.focus();
    }
}

function filtrarProductosInventario(textoBusqueda, estadoStock) {
    const consulta = String(textoBusqueda || '').trim().toLowerCase();
    const estado = estadoStock || 'todos';

    if (!Array.isArray(productos)) return [];

    return productos.filter(function (prod) {
        const stockActual = Number(prod.stock || 0);

        if (estado === 'disponibles' && stockActual <= 0) {
            return false;
        }

        if (estado === 'agotados' && stockActual > 0) {
            return false;
        }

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

function renderizarInventario() {
    if (!tablaStock) return;

    const adminActivo = typeof window.esAdministrador === 'function' ? window.esAdministrador() : true;
    const textoActual = inputBuscarInvProducto ? inputBuscarInvProducto.value : '';
    const estadoActual = selectFiltroInvEstado ? selectFiltroInvEstado.value : 'todos';
    const productosFiltrados = filtrarProductosInventario(textoActual, estadoActual);

    tablaStock.innerHTML = '';

    if (productosFiltrados.length === 0) {
        const filaVacia = document.createElement('tr');
        filaVacia.innerHTML = '<td colspan="8" style="text-align:center;color:#666;">No hay productos que coincidan con el filtro o búsqueda.</td>';
        tablaStock.appendChild(filaVacia);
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
                : '<br><small style="color:#1e7e34;font-weight:bold;">Disponible</small>';

            const tdId = document.createElement('td');
            tdId.innerHTML = `<strong>${prod.codigoId}</strong>`;

            const tdNombre = document.createElement('td');
            tdNombre.innerHTML = `<strong>${prod.nombre}</strong>`;

            const tdProveedor = document.createElement('td');
            tdProveedor.textContent = prod.proveedor;

            const tdPrecio = document.createElement('td');
            tdPrecio.innerHTML = `<strong>$${Number(prod.precio || 0).toFixed(2)}</strong>`;

            const tdStock = document.createElement('td');
            tdStock.innerHTML = `<strong>${stockNum}</strong>${etiquetaEstadoStock}`;

            const tdNota = document.createElement('td');
            tdNota.textContent = prod.nota;

            const tdMalEstado = document.createElement('td');
            tdMalEstado.innerHTML = contenidoMalEstado;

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

            fila.appendChild(tdId);
            fila.appendChild(tdNombre);
            fila.appendChild(tdProveedor);
            fila.appendChild(tdPrecio);
            fila.appendChild(tdStock);
            fila.appendChild(tdNota);
            fila.appendChild(tdMalEstado);
            fila.appendChild(tdAcciones);

            tablaStock.appendChild(fila);
        });
    }

    if (typeof window.sincronizarMovimientosInventario === 'function') {
        window.sincronizarMovimientosInventario();
    }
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
        if (typeof activarSeccion === 'function') {
            activarSeccion('secInventario', {
                botonActivo: btnInvProductos,
                titulo: titulo
            });
        } else if (tituloPantallaActual) {
            tituloPantallaActual.textContent = titulo;
            document.title = `${titulo} — Gestión Local`;
        }
        mostrarSubvistaInventario('productos', false);
        renderizarInventario();
        if (typeof cambiarEstadoBarraLateral === 'function') {
            cambiarEstadoBarraLateral(false);
        }
    });
}

if (btnInvEditor) {
    btnInvEditor.addEventListener('click', function () {
        const titulo = '🛠️ Inventario — Registrar y Movimientos';
        if (typeof activarSeccion === 'function') {
            activarSeccion('secInventario', {
                botonActivo: btnInvEditor,
                titulo: titulo
            });
        } else if (tituloPantallaActual) {
            tituloPantallaActual.textContent = titulo;
            document.title = `${titulo} — Gestión Local`;
        }
        mostrarSubvistaInventario('editor', false);
        if (typeof cambiarEstadoBarraLateral === 'function') {
            cambiarEstadoBarraLateral(false);
        }
    });
}

if (btnIrRegistrarProducto) {
    btnIrRegistrarProducto.addEventListener('click', function () {
        const titulo = '🛠️ Inventario — Registrar y Movimientos';
        alternarSubmenuInventario(true);
        mostrarSubvistaInventario('editor', true);
        if (tituloPantallaActual) {
            tituloPantallaActual.textContent = titulo;
            document.title = `${titulo} — Gestión Local`;
        }
    });
}

if (btnDescargarInventarioPDF) {
    btnDescargarInventarioPDF.addEventListener('click', function () {
        const textoActual = inputBuscarInvProducto ? inputBuscarInvProducto.value : '';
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

if (inputBuscarInvProducto) {
    inputBuscarInvProducto.addEventListener('input', function () {
        renderizarInventario();
    });
}

if (selectFiltroInvEstado) {
    selectFiltroInvEstado.addEventListener('change', function () {
        renderizarInventario();
    });
}

window.mostrarSubvistaInventario = mostrarSubvistaInventario;
window.alternarSubmenuInventario = alternarSubmenuInventario;
window.renderizarTablaStockInventario = renderizarInventario;

mostrarSubvistaInventario('productos', false);
renderizarInventario();