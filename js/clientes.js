// ==========================================
// MÓDULO DE CLIENTES REGISTRADOS E HISTORIAL
// ==========================================

let clientesRegistrados = JSON.parse(localStorage.getItem('app_clientes')) || []; // Lista base de clientes guardados
window.clientesRegistrados = clientesRegistrados;

const tablaClientesRegistrados = document.getElementById('tablaClientesRegistrados'); // Tabla en pestaña Clientes
const inputBuscarClienteHistorial = document.getElementById('buscarClienteHistorial'); // Buscador en pestaña Clientes
const inputBuscarClienteOrden = document.getElementById('buscarClienteOrden'); // Buscador rápido dentro de Crear Orden
const selectClienteExistenteOrden = document.getElementById('selectClienteExistenteOrden'); // Selector rápido en Crear Orden

function guardarClientesRegistrados() { // Persiste clientes en localStorage
    window.clientesRegistrados = clientesRegistrados;
    localStorage.setItem('app_clientes', JSON.stringify(clientesRegistrados));
}

function normalizarClaveCliente(cliente) { // Genera clave única por cédula o nombre+teléfono
    const cedula = String(cliente?.cedula || '').trim().toLowerCase();
    if (cedula) return `ced:${cedula}`;

    const nombre = String(cliente?.nombre || '').trim().toLowerCase();
    const telefono = String(cliente?.telefono || '').trim().toLowerCase();
    return `nom:${nombre}|tel:${telefono}`;
}

function registrarOActualizarClienteDesdeOrden(datosCliente) { // Guarda o actualiza datos básicos del cliente al crear orden
    if (!datosCliente || !String(datosCliente.nombre || '').trim()) return null;

    const clienteLimpio = {
        nombre: String(datosCliente.nombre || '').trim(),
        cedula: String(datosCliente.cedula || '').trim(),
        telefono: String(datosCliente.telefono || '').trim(),
        ubicacion: String(datosCliente.ubicacion || '').trim()
    };

    const clave = normalizarClaveCliente(clienteLimpio);
    const indiceExistente = clientesRegistrados.findIndex(c => normalizarClaveCliente(c) === clave);

    if (indiceExistente !== -1) {
        clientesRegistrados[indiceExistente] = {
            ...clientesRegistrados[indiceExistente],
            nombre: clienteLimpio.nombre || clientesRegistrados[indiceExistente].nombre,
            cedula: clienteLimpio.cedula || clientesRegistrados[indiceExistente].cedula,
            telefono: clienteLimpio.telefono || clientesRegistrados[indiceExistente].telefono,
            ubicacion: clienteLimpio.ubicacion || clientesRegistrados[indiceExistente].ubicacion
        };
    } else {
        clientesRegistrados.unshift({
            id: `cli_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
            ...clienteLimpio
        });
    }

    guardarClientesRegistrados();
    return clave;
}

function construirResumenClientesConOrdenes() { // Combina clientes guardados + órdenes para calcular pedidos, gasto y productos
    const listaOrdenes = Array.isArray(window.ordenes)
        ? window.ordenes
        : (JSON.parse(localStorage.getItem('app_ordenes')) || []);

    const mapaClientes = new Map();

    // Carga primero los clientes guardados explícitamente
    clientesRegistrados.forEach(function (cli) {
        const clave = normalizarClaveCliente(cli);
        mapaClientes.set(clave, {
            id: cli.id || clave,
            clave: clave,
            nombre: cli.nombre || '-',
            cedula: cli.cedula || '-',
            telefono: cli.telefono || '-',
            ubicacion: cli.ubicacion || '-',
            cantidadOrdenes: 0,
            totalGastadoUsd: 0,
            productosPedidosMap: new Map(),
            ordenesCodigos: []
        });
    });

    // Recorre las órdenes para acumular métricas (excluyendo órdenes canceladas del gasto y conteo activo)
    listaOrdenes.forEach(function (ord) {
        if (!ord || !ord.cliente) return;
        const clave = normalizarClaveCliente(ord.cliente);

        if (!mapaClientes.has(clave)) {
            mapaClientes.set(clave, {
                id: clave,
                clave: clave,
                nombre: ord.cliente.nombre || '-',
                cedula: ord.cliente.cedula || '-',
                telefono: ord.cliente.telefono || '-',
                ubicacion: ord.cliente.ubicacion || '-',
                cantidadOrdenes: 0,
                totalGastadoUsd: 0,
                productosPedidosMap: new Map(),
                ordenesCodigos: []
            });
        }

        const ficha = mapaClientes.get(clave);
        ficha.nombre = ord.cliente.nombre || ficha.nombre;
        ficha.cedula = ord.cliente.cedula || ficha.cedula;
        ficha.telefono = ord.cliente.telefono || ficha.telefono;
        ficha.ubicacion = ord.cliente.ubicacion || ficha.ubicacion;

        if (ord.estado === 'Cancelada') return;

        ficha.cantidadOrdenes += 1;
        ficha.totalGastadoUsd = Number((ficha.totalGastadoUsd + Number(ord.total || 0)).toFixed(2));
        if (ord.codigo) {
            ficha.ordenesCodigos.push(ord.codigo);
        }

        (ord.items || []).forEach(function (item) {
            const nombreProd = item.nombre || 'Producto';
            const codigoProd = item.codigoId ? `[${item.codigoId}] ` : '';
            const etiqueta = `${codigoProd}${nombreProd}`;
            const cantActual = ficha.productosPedidosMap.get(etiqueta) || 0;
            ficha.productosPedidosMap.set(etiqueta, cantActual + Number(item.cantidad || 0));
        });
    });

    return Array.from(mapaClientes.values()).map(function (ficha) {
        const productosLista = Array.from(ficha.productosPedidosMap.entries()).map(function ([prod, cant]) {
            return { producto: prod, cantidad: cant };
        });

        return {
            ...ficha,
            productosPedidos: productosLista
        };
    });
}

function renderizarTablaClientes(filtroTexto) { // Renderiza historial de clientes en la pestaña Clientes Registrados
    if (!tablaClientesRegistrados) return;
    const consulta = String(filtroTexto || '').trim().toLowerCase();
    tablaClientesRegistrados.innerHTML = '';

    const clientesResumen = construirResumenClientesConOrdenes().filter(function (cli) {
        if (!consulta) return true;
        const textoProductos = cli.productosPedidos.map(p => `${p.producto} x${p.cantidad}`).join(' ');
        const textoBuscable = [
            cli.nombre,
            cli.cedula,
            cli.telefono,
            cli.ubicacion,
            cli.ordenesCodigos.join(' '),
            textoProductos
        ].join(' ').toLowerCase();

        return textoBuscable.includes(consulta);
    });

    if (clientesResumen.length === 0) {
        const filaVacia = document.createElement('tr');
        filaVacia.innerHTML = '<td colspan="6" style="text-align:center;color:#666;">No hay clientes registrados que coincidan con la búsqueda.</td>';
        tablaClientesRegistrados.appendChild(filaVacia);
        return;
    }

    clientesResumen.forEach(function (cli) {
        const fila = document.createElement('tr');

        const tdCliente = document.createElement('td');
        tdCliente.innerHTML = `
            <strong>${cli.nombre}</strong><br>
            Cédula: ${cli.cedula}<br>
            Tel: ${cli.telefono}
        `;

        const tdUbicacion = document.createElement('td');
        tdUbicacion.textContent = cli.ubicacion;

        const tdOrdenes = document.createElement('td');
        const codigosTexto = cli.ordenesCodigos.length > 0
            ? `<br><small style="color:#555;">${cli.ordenesCodigos.join(', ')}</small>`
            : '';
        tdOrdenes.innerHTML = `<strong>${cli.cantidadOrdenes}</strong>${codigosTexto}`;

        const tdGastado = document.createElement('td');
        tdGastado.innerHTML = `<strong>$${Number(cli.totalGastadoUsd || 0).toFixed(2)}</strong>`;

        const tdProductos = document.createElement('td');
        if (cli.productosPedidos.length === 0) {
            tdProductos.innerHTML = '<span style="color:#666;">Sin productos activos pedidos</span>';
        } else {
            tdProductos.innerHTML = cli.productosPedidos
                .map(p => `• ${p.producto} <strong>(x${p.cantidad})</strong>`)
                .join('<br>');
        }

        const tdAccion = document.createElement('td');
        const btnUsarEnOrden = document.createElement('button');
        btnUsarEnOrden.type = 'button';
        btnUsarEnOrden.className = 'btn-accion';
        btnUsarEnOrden.style.marginTop = '0';
        btnUsarEnOrden.textContent = '➕ Nueva Orden';
        btnUsarEnOrden.addEventListener('click', function () {
            if (typeof window.abrirPestanaCrearOrdenConCliente === 'function') {
                window.abrirPestanaCrearOrdenConCliente(cli);
            }
        });
        tdAccion.appendChild(btnUsarEnOrden);

        fila.appendChild(tdCliente);
        fila.appendChild(tdUbicacion);
        fila.appendChild(tdOrdenes);
        fila.appendChild(tdGastado);
        fila.appendChild(tdProductos);
        fila.appendChild(tdAccion);

        tablaClientesRegistrados.appendChild(fila);
    });
}

function poblarSelectorClientesEnOrden(filtroTexto, clavePreseleccionada) { // Llena el selector rápido dentro de Crear Orden
    if (!selectClienteExistenteOrden) return;
    const consulta = String(filtroTexto || '').trim().toLowerCase();
    const clientes = construirResumenClientesConOrdenes();

    const filtrados = clientes.filter(function (cli) {
        if (!consulta) return true;
        return [cli.nombre, cli.cedula, cli.telefono, cli.ubicacion]
            .join(' ')
            .toLowerCase()
            .includes(consulta);
    });

    selectClienteExistenteOrden.innerHTML = '';

    const opcionVacia = document.createElement('option');
    opcionVacia.value = '';
    opcionVacia.textContent = filtrados.length > 0
        ? '-- Selecciona un cliente registrado para autocompletar --'
        : '-- Sin coincidencias (puedes escribir un cliente nuevo abajo) --';
    selectClienteExistenteOrden.appendChild(opcionVacia);

    filtrados.forEach(function (cli) {
        const opcion = document.createElement('option');
        opcion.value = cli.clave;
        opcion.textContent = `${cli.nombre} | Cédula: ${cli.cedula} | Tel: ${cli.telefono} (${cli.cantidadOrdenes} ord. — $${cli.totalGastadoUsd.toFixed(2)})`;
        if (clavePreseleccionada && clavePreseleccionada === cli.clave) {
            opcion.selected = true;
        }
        selectClienteExistenteOrden.appendChild(opcion);
    });
}

function aplicarDatosClienteAFormularioOrden(claveCliente) { // Rellena automáticamente los campos del cliente en Crear Orden
    const inputNombre = document.getElementById('ordClienteNombre');
    const inputCedula = document.getElementById('ordClienteCedula');
    const inputTelefono = document.getElementById('ordClienteTelefono');
    const inputUbicacion = document.getElementById('ordClienteUbicacion');

    if (!claveCliente) return;

    const clientes = construirResumenClientesConOrdenes();
    const encontrado = clientes.find(c => c.clave === claveCliente);
    if (!encontrado) return;

    if (inputNombre) inputNombre.value = encontrado.nombre && encontrado.nombre !== '-' ? encontrado.nombre : '';
    if (inputCedula) inputCedula.value = encontrado.cedula && encontrado.cedula !== '-' ? encontrado.cedula : '';
    if (inputTelefono) inputTelefono.value = encontrado.telefono && encontrado.telefono !== '-' ? encontrado.telefono : '';
    if (inputUbicacion) inputUbicacion.value = encontrado.ubicacion && encontrado.ubicacion !== '-' ? encontrado.ubicacion : '';
}

if (inputBuscarClienteHistorial) {
    inputBuscarClienteHistorial.addEventListener('input', function () {
        renderizarTablaClientes(inputBuscarClienteHistorial.value);
    });
}

if (inputBuscarClienteOrden) {
    inputBuscarClienteOrden.addEventListener('input', function () {
        poblarSelectorClientesEnOrden(inputBuscarClienteOrden.value);
    });
}

if (selectClienteExistenteOrden) {
    selectClienteExistenteOrden.addEventListener('change', function () {
        aplicarDatosClienteAFormularioOrden(selectClienteExistenteOrden.value);
    });
}

window.registrarOActualizarClienteDesdeOrden = registrarOActualizarClienteDesdeOrden;
window.refrescarModuloClientes = function (clavePreseleccionada) {
    renderizarTablaClientes(inputBuscarClienteHistorial ? inputBuscarClienteHistorial.value : '');
    poblarSelectorClientesEnOrden(inputBuscarClienteOrden ? inputBuscarClienteOrden.value : '', clavePreseleccionada);
    if (clavePreseleccionada) {
        aplicarDatosClienteAFormularioOrden(clavePreseleccionada);
    }
};

window.refrescarModuloClientes();