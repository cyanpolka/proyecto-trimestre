// ==========================================
// MÓDULO DE ÓRDENES DE ENTREGA Y DESPACHO
// ==========================================

let ordenes = JSON.parse(localStorage.getItem('app_ordenes')) || []; // Carga historial de órdenes desde localStorage
let itemsOrdenActual = []; // Arreglo temporal de productos agregados a la orden actual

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

function guardarOrdenes() { // Guarda órdenes en localStorage
    localStorage.setItem('app_ordenes', JSON.stringify(ordenes));
}

function generarCodigoOrden() { // Genera código correlativo ORD-XXX
    const siguienteNumero = ordenes.length + 1;
    return `ORD-${String(siguienteNumero).padStart(3, '0')}`;
}

function alternarPanelCrearOrden(forzarEstado) { // Abre o cierra el panel desplegable de creación de orden
    if (!panelCrearOrden || !btnToggleCrearOrden) return; // Evita errores si no existe

    const debeAbrir = typeof forzarEstado === 'boolean'
        ? forzarEstado
        : !panelCrearOrden.classList.contains('visible');

    if (debeAbrir) { // Abre el formulario
        panelCrearOrden.classList.add('visible');
        btnToggleCrearOrden.textContent = '✖ Ocultar Formulario';
        cargarSelectoresOrden();
        calcularYRenderizarItemsOrden();
        const campoCliente = document.getElementById('ordClienteNombre');
        if (campoCliente) campoCliente.focus();
    } else { // Oculta el formulario para priorizar el historial
        panelCrearOrden.classList.remove('visible');
        btnToggleCrearOrden.textContent = '➕ Crear Orden';
    }
}

if (btnToggleCrearOrden) { // Evento clic botón desplegar crear orden
    btnToggleCrearOrden.addEventListener('click', function () {
        alternarPanelCrearOrden();
    });
}

if (btnCerrarCrearOrden) { // Evento clic botón cerrar panel crear orden
    btnCerrarCrearOrden.addEventListener('click', function () {
        alternarPanelCrearOrden(false);
    });
}

function cargarSelectoresOrden() { // Carga domiciliarios y productos en los selectores de orden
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

function calcularYRenderizarItemsOrden() { // Calcula subtotales y total general de la orden actual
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

btnAgregarItemOrden.addEventListener('click', function () { // Añade ítem a la orden verificando stock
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

formOrden.addEventListener('submit', function (evento) { // Guarda orden, descuenta stock y registra salida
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
            nota: `Orden ${codigoOrden} - Cliente: ${clienteNombre} (${clienteTelefono}) | Domiciliario: ${domAsignado.nombre}`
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

    ordenes.unshift(nuevaOrden);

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
    renderizarHistorialOrdenes(inputBuscarOrden.value);

    const deseaPDF = confirm(
        `¡Orden ${codigoOrden} creada con éxito por un total de $${totalOrden.toFixed(2)}!\n\n` +
        `¿Deseas descargar ahora el PDF de relación de despacho?`
    );
    if (deseaPDF) {
        descargarPDFRelacionDespacho(nuevaOrden.id);
    }
});

function descargarPDFRelacionDespacho(idOrden) { // Genera PDF de relación de despacho
    const orden = ordenes.find(o => o.id === idOrden);
    if (!orden) return;

    const telefonoCliente = orden.cliente?.telefono || '-';

    const lineas = [
        'RELACION DE DESPACHO - ORDEN DE ENTREGA',
        '====================================================================',
        `Numero de orden: ${orden.codigo}`,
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
    lineas.push(`TOTAL GENERAL DE LA ORDEN: $${Number(orden.total).toFixed(2)}`);
    lineas.push('====================================================================');
    lineas.push('Firma del domiciliario: ______________________   Recibe conforme: ______________________');

    let streamContenido = 'BT\n/F1 11 Tf\n50 745 Td\n15 TL\n';
    lineas.forEach(function (linea, idx) {
        const seguro = limpiarTextoPDF(linea);
        if (idx === 0) {
            streamContenido += `/F1 15 Tf\n(${seguro}) Tj\n/F1 11 Tf\nT*\n`;
        } else if (linea.startsWith('TOTAL GENERAL')) {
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
    enlace.download = `relacion_despacho_${limpiarNombreArchivo(orden.codigo)}.pdf`;
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);

    setTimeout(function () {
        URL.revokeObjectURL(urlPDF);
    }, 1000);
}

function renderizarHistorialOrdenes(filtroTexto) { // Filtra y dibuja el historial de órdenes
    const consulta = String(filtroTexto || '').trim().toLowerCase();
    tablaHistorialOrdenes.innerHTML = '';

    const ordenesFiltradas = ordenes.filter(function (ord) {
        if (!consulta) return true;

        const resumenProductos = (ord.items || [])
            .map(it => `${it.codigoId} ${it.nombre}`)
            .join(' ');

        const textoBuscable = [
            ord.codigo,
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
        filaVacia.innerHTML = '<td colspan="6" style="text-align:center;color:#666;">No se encontraron órdenes que coincidan con la búsqueda.</td>';
        tablaHistorialOrdenes.appendChild(filaVacia);
        return;
    }

    ordenesFiltradas.forEach(function (ord) {
        const fila = document.createElement('tr');
        const telefonoCliente = ord.cliente?.telefono || '-';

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

        const tdTotal = document.createElement('td');
        tdTotal.innerHTML = `<strong>$${Number(ord.total || 0).toFixed(2)}</strong>`;

        const tdAcciones = document.createElement('td');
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
        fila.appendChild(tdTotal);
        fila.appendChild(tdAcciones);

        tablaHistorialOrdenes.appendChild(fila);
    });
}

inputBuscarOrden.addEventListener('input', function () {
    renderizarHistorialOrdenes(inputBuscarOrden.value);
});

window.refrescarModuloOrdenes = function () {
    cargarSelectoresOrden();
    calcularYRenderizarItemsOrden();
    renderizarHistorialOrdenes(inputBuscarOrden.value);
};

window.refrescarModuloOrdenes();