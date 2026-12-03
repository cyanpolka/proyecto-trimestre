// ============================================================================
// MÓDULO DE CLIENTES REGISTRADOS: js/clientes.js
// Consolida clientes a partir del historial de órdenes y alimenta el selector
// desplegable de la Estación 01 en la mesa de despacho.
// ============================================================================

const CLAVE_ORDENES_CLIENTES = 'app_ordenes';

const tablaClientesRegistrados = document.getElementById('tablaClientesRegistrados');
const inputBuscarClienteHistorial = document.getElementById('buscarClienteHistorial');

const inputBuscarClienteOrden = document.getElementById('buscarClienteOrden');
const listaDesplegableClientes = document.getElementById('listaDesplegableClientes');
const selectClienteExistenteOrden = document.getElementById('selectClienteExistenteOrden');

/**
 * Obtiene el arreglo actual de órdenes desde memoria global o localStorage.
 * @returns {Array<Object>}
 */
function obtenerOrdenesParaClientes() {
  if (Array.isArray(window.ordenes)) {
    return window.ordenes;
  }
  try {
    const raw = localStorage.getItem(CLAVE_ORDENES_CLIENTES);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

/**
 * Agrupa y consolida la información de clientes a partir de las órdenes registradas.
 * @returns {Array<Object>}
 */
function construirDirectorioClientes() {
  const ordenesLista = obtenerOrdenesParaClientes();
  const mapaClientes = new Map();

  ordenesLista.forEach(function (orden) {
    const nombre = String(orden.clienteNombre || '').trim();
    const cedula = String(orden.clienteCedula || '').trim();
    const telefono = String(orden.clienteTelefono || '').trim();
    const ubicacion = String(orden.clienteUbicacion || '').trim();

    if (!nombre && !cedula && !telefono) return;

    const clave = cedula
      ? `ced:${cedula.toLowerCase()}`
      : `nom:${nombre.toLowerCase()}|tel:${telefono.toLowerCase()}`;

    if (!mapaClientes.has(clave)) {
      mapaClientes.set(clave, {
        clave,
        nombre: nombre || 'Cliente sin nombre',
        cedula: cedula || '-',
        telefono: telefono || '-',
        ubicacion: ubicacion || '-',
        ordenes: [],
        totalGastadoUsd: 0,
        productosSet: new Set()
      });
    }

    const ficha = mapaClientes.get(clave);
    if (nombre) ficha.nombre = nombre;
    if (cedula) ficha.cedula = cedula;
    if (telefono) ficha.telefono = telefono;
    if (ubicacion) ficha.ubicacion = ubicacion;

    ficha.ordenes.push(orden.codigo || 'ORD');

    if (orden.estado !== 'Cancelada') {
      ficha.totalGastadoUsd = Number(
        (ficha.totalGastadoUsd + Number(orden.total || 0)).toFixed(2)
      );
    }

    (orden.items || []).forEach(function (item) {
      if (item.nombre) {
        ficha.productosSet.add(`${item.nombre} (x${item.cantidad || 1})`);
      }
    });
  });

  return Array.from(mapaClientes.values()).map(function (ficha) {
    return {
      clave: ficha.clave,
      nombre: ficha.nombre,
      cedula: ficha.cedula,
      telefono: ficha.telefono,
      ubicacion: ficha.ubicacion,
      ordenes: ficha.ordenes,
      totalGastadoUsd: ficha.totalGastadoUsd,
      productos: Array.from(ficha.productosSet)
    };
  });
}

/**
 * Autocompleta los campos de destino en la Estación 01 con los datos de un cliente.
 * @param {Object} cliente
 */
function aplicarClienteAFormularioOrden(cliente) {
  if (!cliente) return;

  const campoNombre = document.getElementById('ordClienteNombre');
  const campoCedula = document.getElementById('ordClienteCedula');
  const campoTelefono = document.getElementById('ordClienteTelefono');
  const campoUbicacion = document.getElementById('ordClienteUbicacion');

  if (campoNombre) campoNombre.value = cliente.nombre === 'Cliente sin nombre' ? '' : cliente.nombre;
  if (campoCedula) campoCedula.value = cliente.cedula === '-' ? '' : cliente.cedula;
  if (campoTelefono) campoTelefono.value = cliente.telefono === '-' ? '' : cliente.telefono;
  if (campoUbicacion) campoUbicacion.value = cliente.ubicacion === '-' ? '' : cliente.ubicacion;

  if (selectClienteExistenteOrden) {
    selectClienteExistenteOrden.value = cliente.clave;
  }
  if (inputBuscarClienteOrden) {
    inputBuscarClienteOrden.value = `${cliente.nombre} — ${cliente.cedula}`;
  }
}

/**
 * Sincroniza el selector oculto y el menú desplegable de clientes en la Estación 01.
 * @param {string} [filtroTexto='']
 * @param {boolean} [mostrarLista=false]
 */
function sincronizarSelectorClientesOrden(filtroTexto = '', mostrarLista = false) {
  const clientes = construirDirectorioClientes();

  if (selectClienteExistenteOrden) {
    const valorActual = selectClienteExistenteOrden.value;
    selectClienteExistenteOrden.innerHTML =
      '<option value="">-- Selecciona un cliente registrado para autocompletar --</option>';

    clientes.forEach(function (cli) {
      const opt = document.createElement('option');
      opt.value = cli.clave;
      opt.textContent = `${cli.nombre} (${cli.cedula})`;
      selectClienteExistenteOrden.appendChild(opt);
    });

    if (valorActual) {
      selectClienteExistenteOrden.value = valorActual;
    }
  }

  if (!listaDesplegableClientes) return;
  const consulta = String(filtroTexto || '').trim().toLowerCase();

  const filtrados = clientes.filter(function (cli) {
    if (!consulta) return true;
    return [cli.nombre, cli.cedula, cli.telefono, cli.ubicacion]
      .join(' ')
      .toLowerCase()
      .includes(consulta);
  });

  listaDesplegableClientes.innerHTML = '';

  if (filtrados.length === 0) {
    const vacia = document.createElement('div');
    vacia.className = 'opcion-cliente-vacia';
    vacia.textContent = 'No se encontraron clientes registrados con ese criterio.';
    listaDesplegableClientes.appendChild(vacia);
  } else {
    filtrados.forEach(function (cli) {
      const opcion = document.createElement('div');
      opcion.className = 'opcion-cliente-combo';
      opcion.setAttribute('role', 'option');
      opcion.innerHTML = `
        <strong>${cli.nombre}</strong> — ${cli.cedula}
        <small>Tel: ${cli.telefono} · ${cli.ubicacion}</small>
      `;
      opcion.addEventListener('click', function () {
        aplicarClienteAFormularioOrden(cli);
        listaDesplegableClientes.classList.remove('visible');
      });
      listaDesplegableClientes.appendChild(opcion);
    });
  }

  if (mostrarLista) {
    listaDesplegableClientes.classList.add('visible');
  }
}

/**
 * Renderiza la tabla de clientes registrados filtrada por búsqueda.
 */
function renderizarClientesRegistrados() {
  const clientes = construirDirectorioClientes();
  sincronizarSelectorClientesOrden(inputBuscarClienteOrden ? inputBuscarClienteOrden.value : '', false);

  if (!tablaClientesRegistrados) return;
  const consulta = String(inputBuscarClienteHistorial?.value || '').trim().toLowerCase();

  const filtrados = clientes.filter(function (cli) {
    if (!consulta) return true;
    const texto = [
      cli.nombre,
      cli.cedula,
      cli.telefono,
      cli.ubicacion,
      cli.ordenes.join(' '),
      cli.productos.join(' ')
    ]
      .join(' ')
      .toLowerCase();
    return texto.includes(consulta);
  });

  tablaClientesRegistrados.innerHTML = '';

  if (filtrados.length === 0) {
    tablaClientesRegistrados.innerHTML =
      '<tr><td colspan="6" style="text-align:center;color:#94a3b8;">No hay clientes registrados que coincidan con la búsqueda.</td></tr>';
    return;
  }

  filtrados.forEach(function (cli) {
    const fila = document.createElement('tr');

    fila.innerHTML = `
      <td><strong>${cli.nombre}</strong><br><small style="color:#a5b4fc;">CI/RIF: ${cli.cedula}</small><br><small style="color:#94a3b8;">Tel: ${cli.telefono}</small></td>
      <td>${cli.ubicacion}</td>
      <td><strong>${cli.ordenes.length}</strong><br><small style="color:#94a3b8;">${cli.ordenes.join(', ')}</small></td>
      <td><strong>$${Number(cli.totalGastadoUsd || 0).toFixed(2)}</strong></td>
      <td>${cli.productos.length > 0 ? cli.productos.join(', ') : '-'}</td>
    `;

    const tdAccion = document.createElement('td');
    const btnNuevaOrden = document.createElement('button');
    btnNuevaOrden.type = 'button';
    btnNuevaOrden.className = 'btn-secundario';
    btnNuevaOrden.textContent = '🚚 Nueva Orden';
    btnNuevaOrden.addEventListener('click', function () {
      if (typeof activarSeccion === 'function') {
        activarSeccion('secOrdenes', {
          abrirCrearOrden: true,
          titulo: '➕ Crear Órdenes'
        });
      }
      aplicarClienteAFormularioOrden(cli);
    });

    tdAccion.appendChild(btnNuevaOrden);
    fila.appendChild(tdAccion);
    tablaClientesRegistrados.appendChild(fila);
  });
}

if (inputBuscarClienteHistorial) {
  inputBuscarClienteHistorial.addEventListener('input', renderizarClientesRegistrados);
}

if (inputBuscarClienteOrden) {
  inputBuscarClienteOrden.addEventListener('focus', function () {
    sincronizarSelectorClientesOrden(inputBuscarClienteOrden.value, true);
  });

  inputBuscarClienteOrden.addEventListener('input', function () {
    sincronizarSelectorClientesOrden(inputBuscarClienteOrden.value, true);
  });
}

document.addEventListener('click', function (evento) {
  if (!listaDesplegableClientes || !inputBuscarClienteOrden) return;
  const clicDentro =
    evento.target === inputBuscarClienteOrden ||
    listaDesplegableClientes.contains(evento.target);

  if (!clicDentro) {
    listaDesplegableClientes.classList.remove('visible');
  }
});

window.refrescarModuloClientes = renderizarClientesRegistrados;
window.aplicarClienteAFormularioOrden = aplicarClienteAFormularioOrden;
renderizarClientesRegistrados();