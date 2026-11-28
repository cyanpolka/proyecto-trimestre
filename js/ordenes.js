// ==========================================
// MÓDULO DE ÓRDENES DE ENTREGA Y DESPACHO
// ==========================================

let ordenes = JSON.parse(localStorage.getItem('app_ordenes')) || []; // Carga historial de órdenes desde localStorage
let itemsOrdenActual = []; // Arreglo temporal de productos agregados a la orden actual

const METODOS_DIVISAS = ['Dólares', 'Zelle', 'Binance']; // Métodos recaudados en USD ($)
const METODOS_BOLIVARES = ['Bolívares', 'Pago Móvil', 'Transferencia']; // Métodos recaudados en Bs.

const btnToggleCrearOrden = document.getElementById('btnToggleCrearOrden'); // Botón para desplegar/ocultar formulario de orden
const panelCrearOrden = document.getElementById('panelCrearOrden'); // Contenedor desplegable del formulario de orden
const btnCerrarCrearOrden = document.getElementById('btnCerrarCrearOrden'); // Botón para cerrar el panel

const formOrden = document.getElementById('formOrden'); // Formulario de orden
const selectOrdDomiciliario = document.getElementById('ordDomiciliario'); // Selector de domiciliario
const selectOrdProducto = document.getElementById('ordSelectProducto'); // Selector de producto
const inputOrdCantidad = document.getElementById('ordCantidadProducto'); // Input cantidad
const btnAgregarItemOrden = document.getElementById('btnAgregarItemOrden'); // Botón agregar ítem
const tablaItemsOrden = document.getElementById('tablaItemsOrden'); // Tabla ítems de orden
const spanTotalOrden = document.getElementById('ordTotalCalculado'); // Total calculado

const inputBuscarOrden = document.getElementById('buscarOrden'); // Buscador historial
const tablaHistorialOrdenes = document.getElementById('tablaHistorialOrdenes'); // Tabla historial

// Elementos de cancelación de orden
const panelCancelarOrden = document.getElementById('panelCancelarOrden');
const cancelarCodigoOrden = document.getElementById('cancelarCodigoOrden');
const inputCancelarOrdenId = document.getElementById('cancelarOrdenId');
const inputMotivoCancelacion = document.getElementById('inputMotivoCancelacion');
const btnConfirmarCancelarOrden = document.getElementById('btnConfirmarCancelarOrden');
const btnCerrarPanelCancelar = document.getElementById('btnCerrarPanelCancelar');

// Elementos de entrega de orden
const panelEntregarOrden = document.getElementById('panelEntregarOrden');
const entregarCodigoOrden = document.getElementById('entregarCodigoOrden');
const entregarTotalBaseUsd = document.getElementById('entregarTotalBaseUsd');
const inputEntregarOrdenId = document.getElementById('entregarOrdenId');
const selectMetodoPagoOrden = document.getElementById('selectMetodoPagoOrden');
const bloquePagoBolivares = document.getElementById('bloquePagoBolivares');
const inputTasaPagoOrden = document.getElementById('inputTasaPagoOrden');
const inputMontoBolivaresOrden = document.getElementById('inputMontoBolivaresOrden');
const ayudaEquivalenciaBs = document.getElementById('ayudaEquivalenciaBs');
const inputComprobanteOrden = document.getElementById('inputComprobanteOrden');
const previewComprobanteOrden = document.getElementById('previewComprobanteOrden');
const btnConfirmarEntregarOrden = document.getElementById('btnConfirmarEntregarOrden');
const btnCerrarPanelEntregar = document.getElementById('btnCerrarPanelEntregar');

let comprobanteOrdenDataURL = ''; // Guarda temporalmente la imagen del comprobante en Base64

function guardarOrdenes() { // Guarda órdenes en localStorage
    localStorage.setItem('app_ordenes', JSON.stringify(ordenes)); // Serializa y persiste el arreglo de órdenes
}

function obtenerTasaReferenciaActual() { // Lee tasa del dashboard o localStorage
    const inputDash = document.getElementById('dashTasaCambio');
    if (inputDash) {
        const valInput = Number(String(inputDash.value).replace(',', '.').trim());
        if (Number.isFinite(valInput) && valInput > 0) return valInput;
    }
    const raw = localStorage.getItem('app_tasa_cambio');
    const tasa = Number(String(raw ?? '').replace(',', '.').trim());
    return Number.isFinite(tasa) && tasa > 0 ? tasa : 1.0;
}

function registrarIngresoOrdenEntregadaEnDashboard(orden, datosPago) { // Suma al Dashboard solo cuando la orden pasa a Entregada
    try {
        const facturasActuales = JSON.parse(localStorage.getItem('app_facturas')) || [];
        const listaSegura = Array.isArray(facturasActuales) ? facturasActuales : [];

        const registroIngreso = {
            id: orden.id,
            codigo: orden.codigo,
            fecha: datosPago.fechaEntrega,
            timestamp: Date.now(),
            cliente: orden.cliente?.nombre || '-',
            metodoPago: datosPago.metodoPago,
            tasaAplicada: datosPago.tasaAplicada,
            comprobante: datosPago.comprobante || '',
            moneda: datosPago.esBolivares ? 'BS' : 'USD'
        };

        if (datosPago.esBolivares) {
            registroIngreso.totalBs = Number(datosPago.montoBolivares.toFixed(2));
            registroIngreso.monto = Number(datosPago.montoBolivares.toFixed(2));
        } else {
            registroIngreso.totalUsd = Number(datosPago.montoUsd.toFixed(2));
            registroIngreso.monto = Number(datosPago.montoUsd.toFixed(2));
        }

        listaSegura.push(registroIngreso);
        localStorage.setItem('app_facturas', JSON.stringify(listaSegura));
    } catch (error) {
        console.error('Error al registrar el ingreso de la orden entregada:', error);
    }
}

function generarCodigoOrden() { // Genera código correlativo ORD-XXX sin repetir números
    const mayorNumero = ordenes.reduce(function (maximo, ord) {
        const coincidencia = String(ord.codigo || '').match(/(\d+)$/);
        const numero = coincidencia ? parseInt(coincidencia[1], 10) : 0;
        return numero > maximo ? numero : maximo;
    }, 0);
    return `ORD-${String(mayorNumero + 1).padStart(3, '0')}`;
}

function alternarPanelCrearOrden(forzarEstado) { // Abre o cierra el panel desplegable de creación de orden
    if (!panelCrearOrden || !btnToggleCrearOrden) return;

    const debeAbrir = typeof forzarEstado === 'boolean'
        ? forzarEstado
        : !panelCrearOrden.classList.contains('visible');

    if (debeAbrir) {
        panelCrearOrden.classList.add('visible');
        btnToggleCrearOrden.textContent = '✖ Ocultar Formulario';
        cargarSelectoresOrden();
        calcularYRenderizarItemsOrden();
        const campoCliente = document.getElementById('ordClienteNombre');
        if (campoCliente) campoCliente.focus();
    } else {
        panelCrearOrden.classList.remove('visible');
        btnToggleCrearOrden.textContent = '➕ Crear Orden';
    }
}

if (btnToggleCrearOrden) {
    btnToggleCrearOrden.addEventListener('click', function () {
        alternarPanelCrearOrden();
    });
}

if (btnCerrarCrearOrden) {
    btnCerrarCrearOrden.addEventListener('click', function () {
        alternarPanelCrearOrden(false);
    });
}

function cargarSelectoresOrden() { // Carga domiciliarios y productos en los selectores de orden
    if (selectOrdDomiciliario) {
        selectOrdDomiciliario.innerHTML = '';
        if (!Array.isArray(domiciliarios) || domiciliarios.length === 0) {
            selectOrdDomiciliario.innerHTML = '<option value="">Primero registra un domiciliario...</option>';
        } else {
            const opcionInicial = document.createElement('option');
            opcionInicial.value = '';
            opcionInicial.textContent = 'Selecciona un domiciliario...';
            selectOrdDomiciliario.appendChild(opcionInicial);

            domiciliarios.forEach(function (dom) {
                const opcion = document.createElement('option');
                opcion.value = dom.id;
                opcion.textContent = `${dom.nombre} (${dom.cedulaCompleta}) - ${dom.vehiculo}`;
                selectOrdDomiciliario.appendChild(opcion);
            });
        }
    }

    if (selectOrdProducto) {
        selectOrdProducto.innerHTML = '';
        if (!Array.isArray(productos) || productos.length === 0) {
            selectOrdProducto.innerHTML = '<option value="">Primero agrega productos al inventario...</option>';
        } else {
            productos.forEach(function (prod) {
                const opcion = document.createElement('option');
                opcion.value = prod.id;
                const precioFormateado = Number(prod.precio || 0).toFixed(2);
                opcion.textContent = `[${prod.codigoId}] ${prod.nombre} — $${precioFormateado} (Stock: ${prod.stock})`;
                selectOrdProducto.appendChild(opcion);
            });
        }
    }
}

function calcularYRenderizarItemsOrden() { // Calcula subtotales y total general de la orden actual
    if (!tablaItemsOrden || !spanTotalOrden) return 0;
    tablaItemsOrden.innerHTML = '';
    let totalGeneral = 0;

    if (itemsOrdenActual.length === 0) {
        const filaVacia = document.createElement('tr');
        filaVacia.innerHTML = '<td colspan="6" style="text-align:center;color:#666;">Aún no has agregado productos a esta orden.</td>';
        tablaItemsOrden.appendChild(filaVacia);
        spanTotalOrden.textContent = '0.00';
        return 0;
    }

    itemsOrdenActual.forEach(function (item, indice) {
        const subtotal = Number((item.precioUnitario * item.cantidad).toFixed(2));
        totalGeneral = Number((totalGeneral + subtotal).toFixed(2));

        const fila = document.createElement('tr');

        const tdId = document.createElement('td');
        tdId.textContent = item.codigoId;

        const tdNombre = document.createElement('td');
        tdNombre.textContent = item.nombre;

        const tdPrecio = document.createElement('td');
        tdPrecio.textContent = `$${Number(item.precioUnitario).toFixed(2)}`;

        const tdCantidad = document.createElement('td');
        tdCantidad.textContent = item.cantidad;

        const tdSubtotal = document.createElement('td');
        tdSubtotal.innerHTML = `<strong>$${subtotal.toFixed(2)}</strong>`;

        const tdQuitar = document.createElement('td');
        const btnQuitar = document.createElement('button');
        btnQuitar.type = 'button';
        btnQuitar.className = 'btn-eliminar';
        btnQuitar.textContent = '✖ Quitar';
        btnQuitar.addEventListener('click', function () {
            itemsOrdenActual.splice(indice, 1);
            calcularYRenderizarItemsOrden();
        });
        tdQuitar.appendChild(btnQuitar);

        fila.appendChild(tdId);
        fila.appendChild(tdNombre);
        fila.appendChild(tdPrecio);
        fila.appendChild(tdCantidad);
        fila.appendChild(tdSubtotal);
        fila.appendChild(tdQuitar);

        tablaItemsOrden.appendChild(fila);
    });

    spanTotalOrden.textContent = totalGeneral.toFixed(2);
    return totalGeneral;
}

if (btnAgregarItemOrden) {
    btnAgregarItemOrden.addEventListener('click', function () {
        const idProducto = selectOrdProducto.value;
        const cantidadSolicitada = parseInt(inputOrdCantidad.value, 10);

        if (!idProducto) {
            alert('Selecciona un producto válido.');
            return;
        }

        if (!Number.isFinite(cantidadSolicitada) || cantidadSolicitada < 1) {
            alert('Ingresa una cantidad de 1 o más unidades.');
            return;
        }

        const productoReal = productos.find(p => p.id === idProducto);
        if (!productoReal) {
            alert('El producto seleccionado no existe en el inventario.');
            return;
        }

        const itemExistente = itemsOrdenActual.find(i => i.productoId === productoReal.id);
        const cantidadYaEnOrden = itemExistente ? itemExistente.cantidad : 0;
        const cantidadTotalRequerida = cantidadYaEnOrden + cantidadSolicitada;

        if (cantidadTotalRequerida > productoReal.stock) {
            alert(
                `Stock insuficiente para "${productoReal.nombre}". ` +
                `Disponible en inventario: ${productoReal.stock} (ya tienes ${cantidadYaEnOrden} en esta orden).`
            );
            return;
        }

        const precioActual = Number(productoReal.precio || 0);

        if (itemExistente) {
            itemExistente.cantidad = cantidadTotalRequerida;
            itemExistente.precioUnitario = precioActual;
        } else {
            itemsOrdenActual.push({
                productoId: productoReal.id,
                codigoId: productoReal.codigoId,
                nombre: productoReal.nombre,
                precioUnitario: precioActual,
                cantidad: cantidadSolicitada
            });
        }

        inputOrdCantidad.value = '1';
        calcularYRenderizarItemsOrden();
    });
}

if (formOrden) {
    formOrden.addEventListener('submit', function (evento) { // Crea la orden en estado "En Ruta"
        evento.preventDefault();

        const clienteNombre = document.getElementById('ordClienteNombre').value.trim();
        const clienteCedula = document.getElementById('ordClienteCedula').value.trim();
        const clienteTelefono = document.getElementById('ordClienteTelefono').value.trim();
        const clienteUbicacion = document.getElementById('ordClienteUbicacion').value.trim();
        const idDomiciliario = selectOrdDomiciliario.value;

        if (!idDomiciliario) {
            alert('Debes asignar un domiciliario registrado a la orden.');
            return;
        }

        if (itemsOrdenActual.length === 0) {
            alert('Agrega al menos un producto a la orden antes de crearla.');
            return;
        }

        const domAsignado = domiciliarios.find(d => d.id === idDomiciliario);
        if (!domAsignado) {
            alert('El domiciliario seleccionado no fue encontrado.');
            return;
        }

        for (let i = 0; i < itemsOrdenActual.length; i++) {
            const item = itemsOrdenActual[i];
            const prodInventario = productos.find(p => p.id === item.productoId);
            if (!prodInventario || item.cantidad > prodInventario.stock) {
                alert(`No hay suficiente stock de "${item.nombre}" para completar la orden.`);
                return;
            }
        }

        const fechaActual = new Date().toLocaleString();
        const codigoOrden = generarCodigoOrden();

        const itemsGuardados = itemsOrdenActual.map(function (item) {
            const prodInventario = productos.find(p => p.id === item.productoId);
            prodInventario.stock -= item.cantidad;

            movimientos.unshift({
                fecha: fechaActual,
                producto: `${prodInventario.nombre} [${prodInventario.codigoId}]`,
                tipo: 'SALIDA',
                cantidad: item.cantidad,
                nota: `Orden ${codigoOrden} (En Ruta) - Cliente: ${clienteNombre} | Domiciliario: ${domAsignado.nombre}`
            });

            const subtotal = Number((item.precioUnitario * item.cantidad).toFixed(2));
            return {
                productoId: item.productoId,
                codigoId: item.codigoId,
                nombre: item.nombre,
                precioUnitario: Number(item.precioUnitario.toFixed(2)),
                cantidad: item.cantidad,
                subtotal: subtotal
            };
        });

        const totalOrden = Number(
            itemsGuardados.reduce((acum, it) => acum + it.subtotal, 0).toFixed(2)
        );

        const nuevaOrden = {
            id: Date.now().toString() + Math.floor(Math.random() * 1000),
            codigo: codigoOrden,
            fecha: fechaActual,
            timestamp: Date.now(),
            estado: 'En Ruta', // Estado inicial al crear la orden
            motivoCancelacion: '',
            pago: null,
            cliente: {
                nombre: clienteNombre,
                cedula: clienteCedula,
                telefono: clienteTelefono,
                ubicacion: clienteUbicacion
            },
            domiciliario: {
                id: domAsignado.id,
                nombre: domAsignado.nombre,
                cedula: domAsignado.cedulaCompleta,
                telefono: domAsignado.telefono,
                vehiculo: domAsignado.vehiculo
            },
            items: itemsGuardados,
            total: totalOrden
        };

        ordenes.unshift(nuevaOrden); // Pasa al historial en estado "En Ruta" (NO suma al Dashboard aún)

        if (typeof guardarTodo === 'function') {
            guardarTodo();
        }
        guardarOrdenes();

        if (typeof renderizarInventario === 'function') {
            renderizarInventario();
        }
        if (typeof window.refrescarModuloAdmin === 'function') {
            window.refrescarModuloAdmin();
        }

        formOrden.reset();
        itemsOrdenActual = [];
        calcularYRenderizarItemsOrden();
        cargarSelectoresOrden();
        alternarPanelCrearOrden(false);
        renderizarHistorialOrdenes(inputBuscarOrden ? inputBuscarOrden.value : '');

        const deseaPDF = confirm(
            `¡Orden ${codigoOrden} creada en estado "En Ruta" por $${totalOrden.toFixed(2)}!\n\n` +
            `¿Deseas descargar ahora el PDF de relación de despacho?`
        );
        if (deseaPDF) {
            descargarPDFRelacionDespacho(nuevaOrden.id);
        }
    });
}

// ==========================================
// CANCELAR ORDEN EN RUTA (DEVUELVE STOCK + NOTA)
// ==========================================
function abrirPanelCancelarOrden(idOrden) {
    const ord = ordenes.find(o => o.id === idOrden);
    if (!ord || ord.estado !== 'En Ruta') return;

    cerrarPanelEntregarOrden();
    if (panelCancelarOrden) {
        inputCancelarOrdenId.value = ord.id;
        cancelarCodigoOrden.textContent = ord.codigo;
        inputMotivoCancelacion.value = '';
        panelCancelarOrden.style.display = 'block';
        inputMotivoCancelacion.focus();
        panelCancelarOrden.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
}

function cerrarPanelCancelarOrden() {
    if (!panelCancelarOrden) return;
    inputCancelarOrdenId.value = '';
    inputMotivoCancelacion.value = '';
    panelCancelarOrden.style.display = 'none';
}

if (btnCerrarPanelCancelar) {
    btnCerrarPanelCancelar.addEventListener('click', cerrarPanelCancelarOrden);
}

if (btnConfirmarCancelarOrden) {
    btnConfirmarCancelarOrden.addEventListener('click', function () {
        const idOrden = inputCancelarOrdenId.value;
        const motivo = String(inputMotivoCancelacion.value || '').trim();
        const ord = ordenes.find(o => o.id === idOrden);

        if (!ord || ord.estado !== 'En Ruta') return;
        if (!motivo) {
            alert('Debes ingresar una nota con el motivo de cancelación.');
            inputMotivoCancelacion.focus();
            return;
        }

        const fechaCancelacion = new Date().toLocaleString();

        // Devuelve cada producto de la orden al inventario
        (ord.items || []).forEach(function (item) {
            const prodInventario = productos.find(p => p.id === item.productoId || p.codigoId === item.codigoId);
            if (prodInventario) {
                prodInventario.stock += Number(item.cantidad || 0);
            }

            movimientos.unshift({
                fecha: fechaCancelacion,
                producto: `${item.nombre} [${item.codigoId}]`,
                tipo: 'ENTRADA',
                cantidad: Number(item.cantidad || 0),
                nota: `Devolución por cancelación de orden ${ord.codigo} — Motivo: ${motivo}`
            });
        });

        ord.estado = 'Cancelada';
        ord.motivoCancelacion = motivo;
        ord.fechaCancelacion = fechaCancelacion;

        if (typeof guardarTodo === 'function') {
            guardarTodo();
        }
        guardarOrdenes();
        cerrarPanelCancelarOrden();

        if (typeof renderizarInventario === 'function') {
            renderizarInventario();
        }
        if (typeof window.refrescarModuloAdmin === 'function') {
            window.refrescarModuloAdmin();
        }
        renderizarHistorialOrdenes(inputBuscarOrden ? inputBuscarOrden.value : '');
        alert(`Orden ${ord.codigo} cancelada. Los productos regresaron al inventario.`);
    });
}

// ==========================================
// ENTREGAR ORDEN EN RUTA (MÉTODO DE PAGO + MONTO/TASA BS + COMPROBANTE)
// ==========================================
function actualizarVisibilidadCamposBolivares() {
    const metodo = selectMetodoPagoOrden ? selectMetodoPagoOrden.value : '';
    const esBs = METODOS_BOLIVARES.includes(metodo);
    const idOrden = inputEntregarOrdenId ? inputEntregarOrdenId.value : '';
    const ord = ordenes.find(o => o.id === idOrden);
    const totalUsd = ord ? Number(ord.total || 0) : 0;

    if (bloquePagoBolivares) {
        bloquePagoBolivares.style.display = esBs ? 'block' : 'none';
    }

    if (esBs && inputTasaPagoOrden && inputMontoBolivaresOrden) {
        const tasaActual = obtenerTasaReferenciaActual();
        if (!inputTasaPagoOrden.value) {
            inputTasaPagoOrden.value = tasaActual.toFixed(2);
        }
        const tasaUsada = Number(String(inputTasaPagoOrden.value).replace(',', '.').trim()) || tasaActual;
        if (!inputMontoBolivaresOrden.value) {
            inputMontoBolivaresOrden.value = (totalUsd * tasaUsada).toFixed(2);
        }
        if (ayudaEquivalenciaBs) {
            ayudaEquivalenciaBs.textContent = `Referencia base: $${totalUsd.toFixed(2)} × ${tasaUsada.toFixed(2)} Bs/$ = ${(totalUsd * tasaUsada).toFixed(2)} Bs`;
        }
    }
}

function abrirPanelEntregarOrden(idOrden) {
    const ord = ordenes.find(o => o.id === idOrden);
    if (!ord || ord.estado !== 'En Ruta') return;

    cerrarPanelCancelarOrden();
    if (panelEntregarOrden) {
        inputEntregarOrdenId.value = ord.id;
        entregarCodigoOrden.textContent = ord.codigo;
        entregarTotalBaseUsd.textContent = `$${Number(ord.total || 0).toFixed(2)}`;
        selectMetodoPagoOrden.value = '';
        inputTasaPagoOrden.value = obtenerTasaReferenciaActual().toFixed(2);
        inputMontoBolivaresOrden.value = '';
        inputComprobanteOrden.value = '';
        comprobanteOrdenDataURL = '';
        if (previewComprobanteOrden) {
            previewComprobanteOrden.src = '';
            previewComprobanteOrden.style.display = 'none';
        }
        if (bloquePagoBolivares) {
            bloquePagoBolivares.style.display = 'none';
        }
        panelEntregarOrden.style.display = 'block';
        selectMetodoPagoOrden.focus();
        panelEntregarOrden.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
}

function cerrarPanelEntregarOrden() {
    if (!panelEntregarOrden) return;
    inputEntregarOrdenId.value = '';
    selectMetodoPagoOrden.value = '';
    inputTasaPagoOrden.value = '';
    inputMontoBolivaresOrden.value = '';
    inputComprobanteOrden.value = '';
    comprobanteOrdenDataURL = '';
    if (previewComprobanteOrden) {
        previewComprobanteOrden.src = '';
        previewComprobanteOrden.style.display = 'none';
    }
    if (bloquePagoBolivares) {
        bloquePagoBolivares.style.display = 'none';
    }
    panelEntregarOrden.style.display = 'none';
}

if (selectMetodoPagoOrden) {
    selectMetodoPagoOrden.addEventListener('change', function () {
        inputMontoBolivaresOrden.value = '';
        actualizarVisibilidadCamposBolivares();
    });
}

if (inputTasaPagoOrden) {
    inputTasaPagoOrden.addEventListener('input', function () {
        const idOrden = inputEntregarOrdenId ? inputEntregarOrdenId.value : '';
        const ord = ordenes.find(o => o.id === idOrden);
        const totalUsd = ord ? Number(ord.total || 0) : 0;
        const tasaVal = Number(String(inputTasaPagoOrden.value).replace(',', '.').trim());
        if (Number.isFinite(tasaVal) && tasaVal > 0) {
            inputMontoBolivaresOrden.value = (totalUsd * tasaVal).toFixed(2);
            if (ayudaEquivalenciaBs) {
                ayudaEquivalenciaBs.textContent = `Referencia base: $${totalUsd.toFixed(2)} × ${tasaVal.toFixed(2)} Bs/$ = ${(totalUsd * tasaVal).toFixed(2)} Bs`;
            }
        }
    });
}

if (inputComprobanteOrden) {
    inputComprobanteOrden.addEventListener('change', function () {
        if (typeof leerImagenComoDataURL === 'function' && previewComprobanteOrden) {
            leerImagenComoDataURL(inputComprobanteOrden, previewComprobanteOrden, function (dataURL) {
                comprobanteOrdenDataURL = dataURL;
            });
        } else {
            const archivo = inputComprobanteOrden.files[0];
            if (!archivo) {
                comprobanteOrdenDataURL = '';
                return;
            }
            const lector = new FileReader();
            lector.onload = function (e) {
                comprobanteOrdenDataURL = e.target.result;
                if (previewComprobanteOrden) {
                    previewComprobanteOrden.src = comprobanteOrdenDataURL;
                    previewComprobanteOrden.style.display = 'block';
                }
            };
            lector.readAsDataURL(archivo);
        }
    });
}

if (btnCerrarPanelEntregar) {
    btnCerrarPanelEntregar.addEventListener('click', cerrarPanelEntregarOrden);
}

if (btnConfirmarEntregarOrden) {
    btnConfirmarEntregarOrden.addEventListener('click', function () {
        const idOrden = inputEntregarOrdenId.value;
        const ord = ordenes.find(o => o.id === idOrden);
        if (!ord || ord.estado !== 'En Ruta') return;

        const metodoPago = selectMetodoPagoOrden.value;
        if (!metodoPago) {
            alert('Selecciona el método en que se recaudó el pago.');
            selectMetodoPagoOrden.focus();
            return;
        }

        if (!comprobanteOrdenDataURL) {
            alert('Debes subir una imagen de comprobante antes de marcar la orden como Entregada.');
            inputComprobanteOrden.focus();
            return;
        }

        const esBolivares = METODOS_BOLIVARES.includes(metodoPago);
        let tasaAplicada = null;
        let montoBolivares = 0;
        let montoUsd = Number(ord.total || 0);

        if (esBolivares) {
            tasaAplicada = Number(String(inputTasaPagoOrden.value).replace(',', '.').trim());
            montoBolivares = Number(String(inputMontoBolivaresOrden.value).replace(',', '.').trim());

            if (!Number.isFinite(tasaAplicada) || tasaAplicada <= 0) {
                alert('Ingresa una tasa de cambio válida (mayor a 0) a la que se cobró en Bolívares.');
                inputTasaPagoOrden.focus();
                return;
            }
            if (!Number.isFinite(montoBolivares) || montoBolivares <= 0) {
                alert('Ingresa el monto recaudado en Bolívares (mayor a 0).');
                inputMontoBolivaresOrden.focus();
                return;
            }
        }

        const fechaEntrega = new Date().toLocaleString();
        const datosPago = {
            metodoPago: metodoPago,
            esBolivares: esBolivares,
            tasaAplicada: tasaAplicada,
            montoBolivares: montoBolivares,
            montoUsd: montoUsd,
            comprobante: comprobanteOrdenDataURL,
            fechaEntrega: fechaEntrega
        };

        ord.estado = 'Entregada';
        ord.pago = datosPago;

        registrarIngresoOrdenEntregadaEnDashboard(ord, datosPago);
        guardarOrdenes();
        cerrarPanelEntregarOrden();

        if (typeof window.refrescarModuloDashboard === 'function') {
            window.refrescarModuloDashboard();
        }
        renderizarHistorialOrdenes(inputBuscarOrden ? inputBuscarOrden.value : '');
        alert(`✅ Orden ${ord.codigo} marcada como Entregada y sumada al Dashboard.`);
    });
}

function sanearTextoParaPDF(texto) {
    if (typeof limpiarTextoPDF === 'function') {
        return limpiarTextoPDF(texto);
    }
    return String(texto ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/ñ/g, 'n')
        .replace(/Ñ/g, 'N')
        .replace(/[^\x20-\x7E]/g, '')
        .replace(/\\/g, '\\\\')
        .replace(/\(/g, '\\(')
        .replace(/\)/g, '\\)');
}

function sanearNombreArchivoPDF(nombre) {
    if (typeof limpiarNombreArchivo === 'function') {
        return limpiarNombreArchivo(nombre);
    }
    const limpio = String(nombre || 'archivo')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9_-]+/g, '_')
        .replace(/^_+|_+$/g, '');
    return limpio || 'archivo';
}

function descargarPDFRelacionDespacho(idOrden) {
    const orden = ordenes.find(o => o.id === idOrden);
    if (!orden) return;

    const telefonoCliente = orden.cliente?.telefono || '-';
    const estadoActual = orden.estado || 'En Ruta';

    const lineas = [
        'RELACION DE DESPACHO - ORDEN DE ENTREGA',
        '====================================================================',
        `Numero de orden: ${orden.codigo}`,
        `Estado actual: ${estadoActual}`,
        `Fecha de emision: ${orden.fecha}`,
        '',
        '1. DATOS DEL CLIENTE',
        `Nombre: ${orden.cliente.nombre}`,
        `Cedula: ${orden.cliente.cedula}`,
        `Telefono: ${telefonoCliente}`,
        `Ubicacion de entrega: ${orden.cliente.ubicacion}`,
        '',
        '2. DOMICILIARIO ASIGNADO',
        `Nombre: ${orden.domiciliario.nombre}`,
        `Cedula: ${orden.domiciliario.cedula}`,
        `Telefono: ${orden.domiciliario.telefono}`,
        `Vehiculo: ${orden.domiciliario.vehiculo}`,
        '',
        '3. DETALLE DE PRODUCTOS A DESPACHAR',
        '--------------------------------------------------------------------'
    ];

    orden.items.forEach(function (item, i) {
        lineas.push(
            `${i + 1}. [${item.codigoId}] ${item.nombre} | ` +
            `Cant: ${item.cantidad} x $${Number(item.precioUnitario).toFixed(2)} = ` +
            `$${Number(item.subtotal).toFixed(2)}`
        );
    });

    lineas.push('--------------------------------------------------------------------');
    lineas.push(`TOTAL BASE DE LA ORDEN (USD): $${Number(orden.total).toFixed(2)}`);

    if (estadoActual === 'Cancelada' && orden.motivoCancelacion) {
        lineas.push(`MOTIVO DE CANCELACION: ${orden.motivoCancelacion}`);
    } else if (estadoActual === 'Entregada' && orden.pago) {
        lineas.push(`METODO DE PAGO: ${orden.pago.metodoPago}`);
        if (orden.pago.esBolivares) {
            lineas.push(`MONTO RECAUDADO: ${Number(orden.pago.montoBolivares).toFixed(2)} Bs (Tasa: ${Number(orden.pago.tasaAplicada).toFixed(2)} Bs/$)`);
        } else {
            lineas.push(`MONTO RECAUDADO: $${Number(orden.pago.montoUsd).toFixed(2)}`);
        }
    }

    lineas.push('====================================================================');
    lineas.push('Firma del domiciliario: ______________________   Recibe conforme: ______________________');

    let streamContenido = 'BT\n/F1 11 Tf\n50 745 Td\n15 TL\n';
    lineas.forEach(function (linea, idx) {
        const seguro = sanearTextoParaPDF(linea);
        if (idx === 0) {
            streamContenido += `/F1 15 Tf\n(${seguro}) Tj\n/F1 11 Tf\nT*\n`;
        } else if (linea.startsWith('TOTAL BASE')) {
            streamContenido += `/F1 12 Tf\n(${seguro}) Tj\n/F1 11 Tf\nT*\n`;
        } else {
            streamContenido += `(${seguro}) Tj\nT*\n`;
        }
    });
    streamContenido += 'ET\n';

    const obj1 = '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n';
    const obj2 = '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n';
    const obj3 = '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n';
    const obj4 = `4 0 obj\n<< /Length ${streamContenido.length} >>\nstream\n${streamContenido}endstream\nendobj\n`;
    const obj5 = '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n';

    const cabecera = '%PDF-1.4\n';
    const pos1 = cabecera.length;
    const pos2 = pos1 + obj1.length;
    const pos3 = pos2 + obj2.length;
    const pos4 = pos3 + obj3.length;
    const pos5 = pos4 + obj4.length;
    const posXref = pos5 + obj5.length;

    const pad10 = n => String(n).padStart(10, '0');

    const xref =
        'xref\n' +
        '0 6\n' +
        '0000000000 65535 f \n' +
        `${pad10(pos1)} 00000 n \n` +
        `${pad10(pos2)} 00000 n \n` +
        `${pad10(pos3)} 00000 n \n` +
        `${pad10(pos4)} 00000 n \n` +
        `${pad10(pos5)} 00000 n \n`;

    const trailer =
        'trailer\n' +
        '<< /Size 6 /Root 1 0 R >>\n' +
        'startxref\n' +
        `${posXref}\n` +
        '%%EOF';

    const pdfFinal = cabecera + obj1 + obj2 + obj3 + obj4 + obj5 + xref + trailer;
    const blobPDF = new Blob([pdfFinal], { type: 'application/pdf' });
    const urlPDF = URL.createObjectURL(blobPDF);

    const enlace = document.createElement('a');
    enlace.href = urlPDF;
    enlace.download = `relacion_despacho_${sanearNombreArchivoPDF(orden.codigo)}.pdf`;
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);

    setTimeout(function () {
        URL.revokeObjectURL(urlPDF);
    }, 1000);
}

function renderizarHistorialOrdenes(filtroTexto) {
    if (!tablaHistorialOrdenes) return;
    const consulta = String(filtroTexto || '').trim().toLowerCase();
    tablaHistorialOrdenes.innerHTML = '';

    const ordenesFiltradas = ordenes.filter(function (ord) {
        if (!consulta) return true;

        const resumenProductos = (ord.items || [])
            .map(it => `${it.codigoId} ${it.nombre}`)
            .join(' ');

        const textoBuscable = [
            ord.codigo,
            ord.estado || 'En Ruta',
            ord.motivoCancelacion || '',
            ord.pago?.metodoPago || '',
            ord.fecha,
            ord.cliente?.nombre,
            ord.cliente?.cedula,
            ord.cliente?.telefono,
            ord.cliente?.ubicacion,
            ord.domiciliario?.nombre,
            ord.domiciliario?.cedula,
            resumenProductos
        ]
            .join(' ')
            .toLowerCase();

        return textoBuscable.includes(consulta);
    });

    if (ordenesFiltradas.length === 0) {
        const filaVacia = document.createElement('tr');
        filaVacia.innerHTML = '<td colspan="7" style="text-align:center;color:#666;">No se encontraron órdenes que coincidan con la búsqueda.</td>';
        tablaHistorialOrdenes.appendChild(filaVacia);
        return;
    }

    ordenesFiltradas.forEach(function (ord) {
        const fila = document.createElement('tr');
        const telefonoCliente = ord.cliente?.telefono || '-';
        const estadoActual = ord.estado || 'En Ruta';

        const tdOrden = document.createElement('td');
        tdOrden.innerHTML = `<strong>${ord.codigo}</strong><br><span style="font-size:11px;color:#666;">${ord.fecha}</span>`;

        const tdCliente = document.createElement('td');
        tdCliente.innerHTML = `
            <strong>${ord.cliente.nombre}</strong><br>
            Cédula: ${ord.cliente.cedula}<br>
            Teléfono: ${telefonoCliente}<br>
            Ubicación: ${ord.cliente.ubicacion}
        `;

        const tdDom = document.createElement('td');
        tdDom.innerHTML = `
            <strong>${ord.domiciliario.nombre}</strong><br>
            Cédula: ${ord.domiciliario.cedula}<br>
            Vehículo: ${ord.domiciliario.vehiculo}
        `;

        const tdItems = document.createElement('td');
        tdItems.innerHTML = (ord.items || [])
            .map(it => `• [${it.codigoId}] ${it.nombre} x${it.cantidad} ($${Number(it.subtotal).toFixed(2)})`)
            .join('<br>');

        const tdEstadoPago = document.createElement('td');
        if (estadoActual === 'En Ruta') {
            tdEstadoPago.innerHTML = `<span class="badge-estado badge-en-ruta">🚚 En Ruta</span>`;
        } else if (estadoActual === 'Cancelada') {
            tdEstadoPago.innerHTML = `
                <span class="badge-estado badge-cancelada">❌ Cancelada</span><br>
                <small style="color:#842029;">Motivo: ${ord.motivoCancelacion || '-'}</small>
            `;
        } else {
            const detallePago = ord.pago?.esBolivares
                ? `${Number(ord.pago.montoBolivares).toFixed(2)} Bs (Tasa: ${Number(ord.pago.tasaAplicada).toFixed(2)})`
                : `$${Number(ord.pago?.montoUsd ?? ord.total).toFixed(2)}`;
            tdEstadoPago.innerHTML = `
                <span class="badge-estado badge-entregada">✅ Entregada</span><br>
                <small><strong>${ord.pago?.metodoPago || '-'}</strong>: ${detallePago}</small>
            `;
            if (ord.pago?.comprobante) {
                const miniComp = document.createElement('img');
                miniComp.src = ord.pago.comprobante;
                miniComp.alt = `Comprobante ${ord.codigo}`;
                miniComp.title = 'Clic para ver comprobante en grande';
                miniComp.className = 'miniatura-tabla';
                miniComp.addEventListener('click', function () {
                    if (typeof abrirImagenGrande === 'function') {
                        abrirImagenGrande(ord.pago.comprobante, `Comprobante ${ord.codigo}`);
                    }
                });
                tdEstadoPago.appendChild(miniComp);
            }
        }

        const tdTotal = document.createElement('td');
        tdTotal.innerHTML = `<strong>$${Number(ord.total || 0).toFixed(2)}</strong>`;

        const tdAcciones = document.createElement('td');

        if (estadoActual === 'En Ruta') {
            const btnEntregar = document.createElement('button');
            btnEntregar.type = 'button';
            btnEntregar.className = 'btn-accion';
            btnEntregar.style.marginTop = '0';
            btnEntregar.style.marginBottom = '6px';
            btnEntregar.textContent = '✅ Entregada';
            btnEntregar.addEventListener('click', function () {
                abrirPanelEntregarOrden(ord.id);
            });
            tdAcciones.appendChild(btnEntregar);

            const btnCancelar = document.createElement('button');
            btnCancelar.type = 'button';
            btnCancelar.className = 'btn-eliminar';
            btnCancelar.style.marginBottom = '6px';
            btnCancelar.textContent = '❌ Cancelar Orden';
            btnCancelar.addEventListener('click', function () {
                abrirPanelCancelarOrden(ord.id);
            });
            tdAcciones.appendChild(btnCancelar);
        }

        const btnPDF = document.createElement('button');
        btnPDF.type = 'button';
        btnPDF.className = 'btn-pdf';
        btnPDF.textContent = '📥 PDF Despacho';
        btnPDF.addEventListener('click', function () {
            descargarPDFRelacionDespacho(ord.id);
        });
        tdAcciones.appendChild(btnPDF);

        fila.appendChild(tdOrden);
        fila.appendChild(tdCliente);
        fila.appendChild(tdDom);
        fila.appendChild(tdItems);
        fila.appendChild(tdEstadoPago);
        fila.appendChild(tdTotal);
        fila.appendChild(tdAcciones);

        tablaHistorialOrdenes.appendChild(fila);
    });
}

if (inputBuscarOrden) {
    inputBuscarOrden.addEventListener('input', function () {
        renderizarHistorialOrdenes(inputBuscarOrden.value);
    });
}

window.refrescarModuloOrdenes = function () {
    cargarSelectoresOrden();
    calcularYRenderizarItemsOrden();
    renderizarHistorialOrdenes(inputBuscarOrden ? inputBuscarOrden.value : '');
};

window.refrescarModuloOrdenes();