// ============================================================================
// MÓDULO DE ADMINISTRACIÓN, USUARIOS Y PERMISOS DE VENTANA: js/admin.js
// ============================================================================

const OPCIONES_VENTANAS_PERMISO = [
  { clave: 'secDashboard', etiqueta: '📊 Dashboard' },
  { clave: 'secOrdenes', etiqueta: '🧾 Historial de Órdenes' },
  { clave: 'crearOrden', etiqueta: '➕ Crear Órdenes' },
  { clave: 'secClientes', etiqueta: '👥 Clientes Registrados' },
  { clave: 'secInventario', etiqueta: '📦 Ver Inventario' },
  { clave: 'secDomiciliarios', etiqueta: '🛵 Registrar Domiciliario' },
  { clave: 'secAdministradores', etiqueta: '🛡️ Administradores' }
];

const listaPermisosVentanas = document.getElementById('listaPermisosVentanas');
const selectRolNuevoUsuario = document.getElementById('selectRolNuevoUsuario');
const btnMarcarTodosPermisos = document.getElementById('btnMarcarTodosPermisos');
const btnLimpiarTodosPermisos = document.getElementById('btnLimpiarTodosPermisos');

function sincronizarEstadoVisualPermisos() {
  if (!listaPermisosVentanas) return;
  const etiquetas = listaPermisosVentanas.querySelectorAll('.item-permiso-circular');
  etiquetas.forEach(function (label) {
    const chk = label.querySelector('input[type="checkbox"]');
    label.classList.toggle('activo', Boolean(chk && chk.checked));
  });
}

function establecerPermisosSeleccionados(clavesActivas) {
  if (!listaPermisosVentanas) return;
  const setActivas = new Set(Array.isArray(clavesActivas) ? clavesActivas : []);
  const inputs = listaPermisosVentanas.querySelectorAll('input[type="checkbox"]');
  inputs.forEach(function (chk) {
    chk.checked = setActivas.has(chk.value);
  });
  sincronizarEstadoVisualPermisos();
}

function obtenerPermisosSeleccionados() {
  if (!listaPermisosVentanas) return [];
  return Array.from(listaPermisosVentanas.querySelectorAll('input[type="checkbox"]:checked')).map(
    chk => chk.value
  );
}

function renderizarSelectorPermisosVentanas() {
  if (!listaPermisosVentanas) return;
  listaPermisosVentanas.innerHTML = '';

  const rolSeleccionado = selectRolNuevoUsuario?.value || 'usuario';
  const porDefecto = rolSeleccionado === 'administrador'
    ? OPCIONES_VENTANAS_PERMISO.map(o => o.clave)
    : ['secDashboard', 'secOrdenes'];

  OPCIONES_VENTANAS_PERMISO.forEach(function (opcion) {
    const marcado = porDefecto.includes(opcion.clave);

    const label = document.createElement('label');
    label.className = `item-permiso-circular${marcado ? ' activo' : ''}`;
    label.htmlFor = `permiso_${opcion.clave}`;

    const texto = document.createElement('span');
    texto.className = 'etiqueta-permiso-texto';
    texto.textContent = opcion.etiqueta;

    const input = document.createElement('input');
    input.type = 'checkbox';
    input.id = `permiso_${opcion.clave}`;
    input.value = opcion.clave;
    input.checked = marcado;
    input.className = 'input-permiso-circular';

    const circulo = document.createElement('span');
    circulo.className = 'circulo-check-permiso';
    circulo.setAttribute('aria-hidden', 'true');

    input.addEventListener('change', sincronizarEstadoVisualPermisos);

    label.appendChild(texto);
    label.appendChild(input);
    label.appendChild(circulo);
    listaPermisosVentanas.appendChild(label);
  });
}

if (selectRolNuevoUsuario) {
  selectRolNuevoUsuario.addEventListener('change', function () {
    if (selectRolNuevoUsuario.value === 'administrador') {
      establecerPermisosSeleccionados(OPCIONES_VENTANAS_PERMISO.map(o => o.clave));
    } else {
      establecerPermisosSeleccionados(['secDashboard', 'secOrdenes']);
    }
  });
}

if (btnMarcarTodosPermisos) {
  btnMarcarTodosPermisos.addEventListener('click', function () {
    establecerPermisosSeleccionados(OPCIONES_VENTANAS_PERMISO.map(o => o.clave));
  });
}

if (btnLimpiarTodosPermisos) {
  btnLimpiarTodosPermisos.addEventListener('click', function () {
    establecerPermisosSeleccionados([]);
  });
}

function esAdminPrincipalProtegido(usuarioObj) {
  return Boolean(
    usuarioObj &&
    (usuarioObj.protegido === true || String(usuarioObj.usuario || '').toLowerCase() === 'admin')
  );
}

function formatearResumenPermisos(usuarioObj) {
  const normalizar = typeof window.normalizarVistasPermitidas === 'function'
    ? window.normalizarVistasPermitidas
    : (v) => Array.isArray(v) ? v : [];
  const vistas = normalizar(usuarioObj.vistasPermitidas, usuarioObj.rol);

  if (vistas.length === 0) {
    return 'Ninguna ventana habilitada';
  }
  if (vistas.length === OPCIONES_VENTANAS_PERMISO.length) {
    return 'Todas las ventanas';
  }

  return vistas
    .map(clave => OPCIONES_VENTANAS_PERMISO.find(op => op.clave === clave)?.etiqueta || clave)
    .join(', ');
}

function refrescarModuloAdmin() {
  const countDom = document.getElementById('adminCountDomiciliarios');
  const countProd = document.getElementById('adminCountProductos');
  const countMov = document.getElementById('adminCountMovimientos');
  const countOrd = document.getElementById('adminCountOrdenes');

  const listaDom = Array.isArray(window.domiciliarios) ? window.domiciliarios : [];
  const listaProd = Array.isArray(window.productos) ? window.productos : [];
  const listaMov = Array.isArray(window.movimientos) ? window.movimientos : [];
  const listaOrd = Array.isArray(window.ordenes) ? window.ordenes : [];

  if (countDom) countDom.textContent = String(listaDom.length);
  if (countProd) countProd.textContent = String(listaProd.length);
  if (countMov) countMov.textContent = String(listaMov.length);
  if (countOrd) countOrd.textContent = String(listaOrd.length);

  renderizarTablaUsuariosAdmin();
}

const btnGuardarUsuarioAdmin = document.getElementById('btnGuardarUsuarioAdmin');
const inputNuevoUsuarioAdmin = document.getElementById('inputNuevoUsuarioAdmin');
const inputNuevaClaveAdmin = document.getElementById('inputNuevaClaveAdmin');
const mensajeRegistroAdmin = document.getElementById('mensajeRegistroAdmin');
const tablaUsuariosAdmin = document.getElementById('tablaUsuariosAdmin');
const mensajeGestionUsuarios = document.getElementById('mensajeGestionUsuarios');

const cajaConfirmarEliminarUsuario = document.getElementById('cajaConfirmarEliminarUsuario');
const textoConfirmarEliminarUsuario = document.getElementById('textoConfirmarEliminarUsuario');
const usuarioPendienteEliminar = document.getElementById('usuarioPendienteEliminar');
const inputClaveConfirmarEliminar = document.getElementById('inputClaveConfirmarEliminar');
const btnConfirmarEliminarUsuario = document.getElementById('btnConfirmarEliminarUsuario');
const btnCancelarEliminarUsuario = document.getElementById('btnCancelarEliminarUsuario');

function obtenerUsuarioSesionActual() {
  try {
    const raw = sessionStorage.getItem('nexstock_sesion_activa');
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function ocultarConfirmacionEliminarUsuario() {
  if (cajaConfirmarEliminarUsuario) cajaConfirmarEliminarUsuario.style.display = 'none';
  if (usuarioPendienteEliminar) usuarioPendienteEliminar.value = '';
  if (inputClaveConfirmarEliminar) inputClaveConfirmarEliminar.value = '';
}

function abrirConfirmacionEliminarUsuario(nombreUsuario) {
  if (String(nombreUsuario || '').toLowerCase() === 'admin') {
    if (mensajeGestionUsuarios) {
      mensajeGestionUsuarios.textContent = 'La cuenta principal "Admin" está protegida y no se puede eliminar.';
    }
    return;
  }

  if (!cajaConfirmarEliminarUsuario || !textoConfirmarEliminarUsuario || !usuarioPendienteEliminar) return;
  usuarioPendienteEliminar.value = nombreUsuario;
  textoConfirmarEliminarUsuario.textContent =
    `Vas a eliminar permanentemente al usuario "${nombreUsuario}". Confirma con tu contraseña de administrador:`;
  cajaConfirmarEliminarUsuario.style.display = 'block';
  if (inputClaveConfirmarEliminar) {
    inputClaveConfirmarEliminar.value = '';
    inputClaveConfirmarEliminar.focus();
  }
}

if (btnCancelarEliminarUsuario) {
  btnCancelarEliminarUsuario.addEventListener('click', ocultarConfirmacionEliminarUsuario);
}

if (btnConfirmarEliminarUsuario) {
  btnConfirmarEliminarUsuario.addEventListener('click', function () {
    const objetivo = (usuarioPendienteEliminar?.value || '').trim();
    const claveAdminIngresada = inputClaveConfirmarEliminar?.value || '';

    if (!objetivo) return;

    if (objetivo.toLowerCase() === 'admin') {
      if (mensajeGestionUsuarios) {
        mensajeGestionUsuarios.textContent = 'La cuenta principal "Admin" no se puede eliminar.';
      }
      ocultarConfirmacionEliminarUsuario();
      return;
    }

    if (!claveAdminIngresada) {
      if (mensajeGestionUsuarios) {
        mensajeGestionUsuarios.textContent = 'Debes ingresar tu contraseña de administrador para eliminar un usuario.';
      }
      return;
    }

    const usuarios = typeof obtenerUsuariosRegistrados === 'function' ? obtenerUsuariosRegistrados() : [];
    const sesionActiva = obtenerUsuarioSesionActual();

    const adminActual = usuarios.find(
      u => sesionActiva && u.usuario.toLowerCase() === sesionActiva.usuario.toLowerCase()
    );

    if (!adminActual || adminActual.clave !== claveAdminIngresada) {
      if (mensajeGestionUsuarios) {
        mensajeGestionUsuarios.textContent = 'Contraseña de administrador incorrecta. No se eliminó el usuario.';
      }
      return;
    }

    if (sesionActiva && sesionActiva.usuario.toLowerCase() === objetivo.toLowerCase()) {
      if (mensajeGestionUsuarios) {
        mensajeGestionUsuarios.textContent = 'No puedes eliminar la cuenta con la que tienes sesión iniciada.';
      }
      ocultarConfirmacionEliminarUsuario();
      return;
    }

    const filtrados = usuarios.filter(u => u.usuario.toLowerCase() !== objetivo.toLowerCase());
    if (filtrados.length === usuarios.length) {
      if (mensajeGestionUsuarios) {
        mensajeGestionUsuarios.textContent = 'No se encontró el usuario indicado.';
      }
      ocultarConfirmacionEliminarUsuario();
      return;
    }

    if (typeof guardarUsuariosRegistrados === 'function') {
      guardarUsuariosRegistrados(filtrados);
    }

    ocultarConfirmacionEliminarUsuario();
    if (mensajeGestionUsuarios) {
      mensajeGestionUsuarios.textContent = `Usuario "${objetivo}" eliminado correctamente.`;
    }
    renderizarTablaUsuariosAdmin();
  });
}

function renderizarTablaUsuariosAdmin() {
  if (!tablaUsuariosAdmin) return;
  const usuarios = typeof obtenerUsuariosRegistrados === 'function' ? obtenerUsuariosRegistrados() : [];
  const sesionActiva = obtenerUsuarioSesionActual();
  tablaUsuariosAdmin.innerHTML = '';

  if (usuarios.length === 0) {
    tablaUsuariosAdmin.innerHTML =
      '<tr><td colspan="5" style="text-align:center;">No hay usuarios registrados.</td></tr>';
    return;
  }

  usuarios.forEach(function (u) {
    const fila = document.createElement('tr');
    const esMismaSesion = sesionActiva && sesionActiva.usuario.toLowerCase() === u.usuario.toLowerCase();
    const esPrincipal = esAdminPrincipalProtegido(u);

    const tdUsuario = document.createElement('td');
    tdUsuario.innerHTML = `<strong>${u.usuario}</strong>${esPrincipal ? ' <small>(Principal)</small>' : ''}${esMismaSesion ? ' <small>(Tú)</small>' : ''}`;

    const tdRol = document.createElement('td');
    tdRol.textContent = u.rol === 'administrador' ? 'Administrador' : 'Usuario';

    const tdPermisos = document.createElement('td');
    tdPermisos.innerHTML = `<span class="badge-permisos-lista">${formatearResumenPermisos(u)}</span>`;

    const tdCambiar = document.createElement('td');
    const selectRol = document.createElement('select');
    selectRol.innerHTML = `
      <option value="usuario" ${u.rol === 'usuario' ? 'selected' : ''}>Usuario</option>
      <option value="administrador" ${u.rol === 'administrador' ? 'selected' : ''}>Administrador</option>
    `;
    selectRol.disabled = esPrincipal;
    selectRol.addEventListener('change', function () {
      const listaActual = typeof obtenerUsuariosRegistrados === 'function' ? obtenerUsuariosRegistrados() : [];
      const idx = listaActual.findIndex(item => item.usuario.toLowerCase() === u.usuario.toLowerCase());
      if (idx === -1) return;

      const nuevoRol = selectRol.value;
      listaActual[idx].rol = nuevoRol;
      if (nuevoRol === 'administrador') {
        listaActual[idx].vistasPermitidas = OPCIONES_VENTANAS_PERMISO.map(o => o.clave);
      }

      if (typeof guardarUsuariosRegistrados === 'function') {
        guardarUsuariosRegistrados(listaActual);
      }

      if (esMismaSesion) {
        sessionStorage.setItem(
          'nexstock_sesion_activa',
          JSON.stringify({
            usuario: listaActual[idx].usuario,
            rol: listaActual[idx].rol,
            vistasPermitidas: listaActual[idx].vistasPermitidas
          })
        );
        localStorage.setItem('nexstock_rol_activo', listaActual[idx].rol);
        if (typeof window.aplicarPermisosPorRol === 'function') {
          window.aplicarPermisosPorRol();
        }
      }

      if (mensajeGestionUsuarios) {
        mensajeGestionUsuarios.textContent = `Rol de "${u.usuario}" actualizado a ${nuevoRol}.`;
      }
      renderizarTablaUsuariosAdmin();
    });
    tdCambiar.appendChild(selectRol);

    const tdEliminar = document.createElement('td');
    const btnEliminar = document.createElement('button');
    btnEliminar.type = 'button';
    btnEliminar.className = 'btn-eliminar';
    btnEliminar.textContent = 'Eliminar';
    btnEliminar.disabled = Boolean(esMismaSesion || esPrincipal);
    btnEliminar.addEventListener('click', function () {
      abrirConfirmacionEliminarUsuario(u.usuario);
    });
    tdEliminar.appendChild(btnEliminar);

    fila.appendChild(tdUsuario);
    fila.appendChild(tdRol);
    fila.appendChild(tdPermisos);
    fila.appendChild(tdCambiar);
    fila.appendChild(tdEliminar);
    tablaUsuariosAdmin.appendChild(fila);
  });
}

if (btnGuardarUsuarioAdmin) {
  btnGuardarUsuarioAdmin.addEventListener('click', function () {
    const usuario = (inputNuevoUsuarioAdmin?.value || '').trim();
    const clave = inputNuevaClaveAdmin?.value || '';
    const rol = selectRolNuevoUsuario?.value || 'usuario';
    const vistasElegidas = obtenerPermisosSeleccionados();

    if (!usuario || !clave) {
      if (mensajeRegistroAdmin) {
        mensajeRegistroAdmin.textContent = 'Completa el nombre de usuario y la contraseña.';
      }
      return;
    }

    if (vistasElegidas.length === 0) {
      if (mensajeRegistroAdmin) {
        mensajeRegistroAdmin.textContent = 'Activa al menos una ventana permitida para este usuario.';
      }
      return;
    }

    const usuarios = typeof obtenerUsuariosRegistrados === 'function' ? obtenerUsuariosRegistrados() : [];
    const yaExiste = usuarios.some(u => u.usuario.toLowerCase() === usuario.toLowerCase());

    if (yaExiste) {
      if (mensajeRegistroAdmin) {
        mensajeRegistroAdmin.textContent = `El usuario "${usuario}" ya existe.`;
      }
      return;
    }

    usuarios.push({
      usuario,
      clave,
      rol,
      vistasPermitidas: vistasElegidas
    });

    if (typeof guardarUsuariosRegistrados === 'function') {
      guardarUsuariosRegistrados(usuarios);
    }

    if (inputNuevoUsuarioAdmin) inputNuevoUsuarioAdmin.value = '';
    if (inputNuevaClaveAdmin) inputNuevaClaveAdmin.value = '';
    if (selectRolNuevoUsuario) selectRolNuevoUsuario.value = 'usuario';
    establecerPermisosSeleccionados(['secDashboard', 'secOrdenes']);

    if (mensajeRegistroAdmin) {
      mensajeRegistroAdmin.textContent = `Usuario "${usuario}" (${rol}) guardado con ${vistasElegidas.length} ventana(s) habilitada(s).`;
    }
    renderizarTablaUsuariosAdmin();
  });
}

const btnLimpiarBaseDatos = document.getElementById('btnLimpiarBaseDatos');
if (btnLimpiarBaseDatos) {
  btnLimpiarBaseDatos.addEventListener('click', function () {
    const primeraConfirmacion = confirm(
      '⚠️ PRIMERA CONFIRMACIÓN:\n¿Estás seguro de que deseas borrar TODOS los datos guardados (domiciliarios, productos, movimientos, órdenes, clientes, proveedores y finanzas)?'
    );
    if (!primeraConfirmacion) return;

    const segundaConfirmacion = confirm(
      '🚨 SEGUNDA CONFIRMACIÓN (ACCIÓN IRREVERSIBLE):\nSe perderán todos los registros locales y la aplicación quedará como nueva. ¿Deseas continuar?'
    );
    if (!segundaConfirmacion) return;

    localStorage.removeItem('app_domiciliarios');
    localStorage.removeItem('app_productos');
    localStorage.removeItem('app_movimientos');
    localStorage.removeItem('app_ordenes');
    localStorage.removeItem('app_tasa_cambio');
    localStorage.removeItem('nexstock_proveedores');
    localStorage.removeItem('nexstock_ordenes_compra');
    localStorage.removeItem('nexstock_inventario_proveedores');
    localStorage.removeItem('nexstock_tasa_manual_prov');

    if (Array.isArray(window.domiciliarios)) window.domiciliarios.length = 0;
    if (Array.isArray(window.productos)) window.productos.length = 0;
    if (Array.isArray(window.movimientos)) window.movimientos.length = 0;
    if (Array.isArray(window.ordenes)) window.ordenes.length = 0;
    if (typeof itemsOrdenActual !== 'undefined' && Array.isArray(itemsOrdenActual)) {
      itemsOrdenActual.length = 0;
    }

    if (typeof renderizarDomiciliarios === 'function') renderizarDomiciliarios();
    if (typeof renderizarInventario === 'function') renderizarInventario();
    if (typeof renderizarHistorialOrdenes === 'function') renderizarHistorialOrdenes();
    if (typeof renderizarItemsOrdenActual === 'function') renderizarItemsOrdenActual();
    if (typeof window.refrescarModuloDashboard === 'function') window.refrescarModuloDashboard();
    if (typeof window.refrescarModuloClientes === 'function') window.refrescarModuloClientes();
    if (typeof window.refrescarModuloProveedores === 'function') window.refrescarModuloProveedores();
    refrescarModuloAdmin();

    alert('✅ Base de datos limpiada por completo. La aplicación está como nueva.');
  });
}

window.refrescarModuloAdmin = refrescarModuloAdmin;
renderizarSelectorPermisosVentanas();
refrescarModuloAdmin();