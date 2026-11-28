// ============================================================================
// MÓDULO DE GESTIÓN Y REGISTRO DE USUARIOS (ADMINISTRADOR): registro.js
// ============================================================================

const ADMIN_PRINCIPAL_NOMBRE = 'Administrador'; // Nombre reservado del administrador principal

const inputNuevoUsuarioAdmin = document.getElementById('inputNuevoUsuarioAdmin'); // Campo del nombre para el nuevo usuario
const inputNuevaClaveAdmin = document.getElementById('inputNuevaClaveAdmin'); // Campo de contraseña para el nuevo usuario
const selectRolNuevoUsuario = document.getElementById('selectRolNuevoUsuario'); // Selector de rol ('usuario' o 'administrador')
const btnGuardarUsuarioAdmin = document.getElementById('btnGuardarUsuarioAdmin'); // Botón para guardar el usuario creado
const mensajeRegistroAdmin = document.getElementById('mensajeRegistroAdmin'); // Párrafo para mensajes de estado o error de registro

const tablaUsuariosAdmin = document.getElementById('tablaUsuariosAdmin'); // Cuerpo de la tabla donde se listan los usuarios
const mensajeGestionUsuarios = document.getElementById('mensajeGestionUsuarios'); // Párrafo para mensajes de cambio de rol o eliminación

const cajaConfirmarEliminarUsuario = document.getElementById('cajaConfirmarEliminarUsuario'); // Caja de confirmación de borrado
const textoConfirmarEliminarUsuario = document.getElementById('textoConfirmarEliminarUsuario'); // Texto que indica qué usuario se borrará
const usuarioPendienteEliminar = document.getElementById('usuarioPendienteEliminar'); // Campo oculto con el nombre del usuario pendiente
const inputClaveConfirmarEliminar = document.getElementById('inputClaveConfirmarEliminar'); // Campo de contraseña del administrador activo
const btnConfirmarEliminarUsuario = document.getElementById('btnConfirmarEliminarUsuario'); // Botón que confirma el borrado tras validar clave
const btnCancelarEliminarUsuario = document.getElementById('btnCancelarEliminarUsuario'); // Botón que cancela la eliminación

// Verifica si una cuenta corresponde al administrador principal
function esAdminPrincipal(nombreUsuario) {
    if (typeof window.esAdministradorPrincipal === 'function') {
        return window.esAdministradorPrincipal(nombreUsuario);
    }
    const objetivo = String(window.USUARIO_ADMIN_PRINCIPAL || ADMIN_PRINCIPAL_NOMBRE).trim().toLowerCase();
    return String(nombreUsuario || '').trim().toLowerCase() === objetivo;
}

// Verifica si quien intenta registrar o gestionar cuentas tiene rol de administrador
function tienePermisoRegistrarUsuario() {
    if (typeof esAdministrador === 'function') {
        return esAdministrador();
    }
    try {
        const sesion = JSON.parse(localStorage.getItem('sesion_proyecto'));
        return Boolean(sesion && sesion.rol === 'administrador');
    } catch (error) {
        return false;
    }
}

// Lee la sesión activa actual de forma segura para saber quién está conectado
function obtenerSesionLoginActual() {
    try {
        return JSON.parse(localStorage.getItem('sesion_proyecto')) || null;
    } catch (error) {
        return null;
    }
}

// Registra un usuario individual en cuentas_proyecto solo si el usuario actual es administrador
function registrarUsuarioDesdeAdmin() {
    if (!tienePermisoRegistrarUsuario()) {
        if (mensajeRegistroAdmin) {
            mensajeRegistroAdmin.textContent = '⛔ Solo un administrador puede registrar nuevos usuarios.';
        }
        return;
    }

    const nuevoNombre = (inputNuevoUsuarioAdmin?.value || '').trim();
    const nuevaClave = inputNuevaClaveAdmin?.value || '';
    const rolElegido = selectRolNuevoUsuario?.value === 'administrador' ? 'administrador' : 'usuario';

    if (!nuevoNombre || !nuevaClave) {
        if (mensajeRegistroAdmin) {
            mensajeRegistroAdmin.textContent = '⚠️ Completa el nombre de usuario y la contraseña.';
        }
        return;
    }

    if (typeof obtenerCuentasIndividuales !== 'function' || typeof CLAVE_CUENTAS_LOGIN === 'undefined') {
        if (mensajeRegistroAdmin) {
            mensajeRegistroAdmin.textContent = '❌ No se pudo acceder a las cuentas.';
        }
        return;
    }

    const cuentas = obtenerCuentasIndividuales();
    const yaExiste = cuentas.some(
        (c) => String(c.usuario || '').toLowerCase() === nuevoNombre.toLowerCase()
    );

    if (yaExiste) {
        if (mensajeRegistroAdmin) {
            mensajeRegistroAdmin.textContent = '❌ Ese nombre de usuario ya existe.';
        }
        return;
    }

    cuentas.push({
        usuario: nuevoNombre,
        clave: nuevaClave,
        rol: rolElegido
    });

    localStorage.setItem(CLAVE_CUENTAS_LOGIN, JSON.stringify(cuentas));

    if (typeof renderizarTablaUsuariosAdmin === 'function') {
        renderizarTablaUsuariosAdmin();
    }

    if (inputNuevoUsuarioAdmin) inputNuevoUsuarioAdmin.value = '';
    if (inputNuevaClaveAdmin) inputNuevaClaveAdmin.value = '';
    if (selectRolNuevoUsuario) selectRolNuevoUsuario.value = 'usuario';
    if (mensajeRegistroAdmin) {
        mensajeRegistroAdmin.textContent = `✅ Cuenta "${nuevoNombre}" guardada con rol "${rolElegido}".`;
    }
}

// Renderiza la tabla de usuarios registrados dentro del panel de administradores
function renderizarTablaUsuariosAdmin() {
    if (!tablaUsuariosAdmin) return;
    if (!tienePermisoRegistrarUsuario()) {
        tablaUsuariosAdmin.innerHTML = '';
        return;
    }
    if (typeof obtenerCuentasIndividuales !== 'function') return;

    const cuentas = obtenerCuentasIndividuales();
    const sesionActual = obtenerSesionLoginActual();
    tablaUsuariosAdmin.innerHTML = '';

    cuentas.forEach((cuenta) => {
        const fila = document.createElement('tr');
        const protegidaComoPrincipal = esAdminPrincipal(cuenta.usuario);

        const celdaUsuario = document.createElement('td');
        celdaUsuario.innerHTML = protegidaComoPrincipal
            ? `${cuenta.usuario} <small style="color:#0d6efd;font-weight:bold;">(Principal)</small>`
            : cuenta.usuario;

        const celdaRol = document.createElement('td');
        celdaRol.textContent = cuenta.rol;

        const celdaCambiarRol = document.createElement('td');
        const selectRol = document.createElement('select');
        selectRol.setAttribute('aria-label', `Cambiar rol de ${cuenta.usuario}`);

        const opcionUsuario = document.createElement('option');
        opcionUsuario.value = 'usuario';
        opcionUsuario.textContent = 'Usuario';
        opcionUsuario.selected = cuenta.rol === 'usuario';
        if (protegidaComoPrincipal) {
            opcionUsuario.disabled = true; // Impide seleccionar 'usuario' para el administrador principal
        }

        const opcionAdmin = document.createElement('option');
        opcionAdmin.value = 'administrador';
        opcionAdmin.textContent = 'Administrador';
        opcionAdmin.selected = cuenta.rol === 'administrador';

        selectRol.appendChild(opcionUsuario);
        selectRol.appendChild(opcionAdmin);
        if (protegidaComoPrincipal) {
            selectRol.disabled = true;
            selectRol.title = 'El administrador principal no puede cambiarse a usuario';
        }

        selectRol.addEventListener('change', function () {
            if (protegidaComoPrincipal && selectRol.value !== 'administrador') {
                selectRol.value = 'administrador';
                if (mensajeGestionUsuarios) {
                    mensajeGestionUsuarios.textContent = '🛡️ El administrador principal no puede cambiarse a usuario.';
                }
                return;
            }
            cambiarRolUsuarioAdmin(cuenta.usuario, selectRol.value);
        });

        celdaCambiarRol.appendChild(selectRol);

        const celdaEliminar = document.createElement('td');
        const btnEliminar = document.createElement('button');
        btnEliminar.type = 'button';
        btnEliminar.className = 'btn-cancelar';
        btnEliminar.style.display = 'inline-block';
        btnEliminar.textContent = '🗑️ Eliminar';

        const esCuentaPropia = Boolean(sesionActual && sesionActual.usuario === cuenta.usuario);
        const esCuentaAdmin = cuenta.rol === 'administrador' || protegidaComoPrincipal;
        btnEliminar.disabled = esCuentaPropia || esCuentaAdmin;

        btnEliminar.addEventListener('click', function () {
            solicitarConfirmacionEliminarUsuario(cuenta.usuario);
        });

        celdaEliminar.appendChild(btnEliminar);

        fila.appendChild(celdaUsuario);
        fila.appendChild(celdaRol);
        fila.appendChild(celdaCambiarRol);
        fila.appendChild(celdaEliminar);

        tablaUsuariosAdmin.appendChild(fila);
    });
}

// Cambia el rol ('usuario' o 'administrador') de una cuenta existente
function cambiarRolUsuarioAdmin(nombreUsuario, nuevoRol) {
    if (!tienePermisoRegistrarUsuario()) return;
    if (typeof obtenerCuentasIndividuales !== 'function' || typeof CLAVE_CUENTAS_LOGIN === 'undefined') return;

    const rolNormalizado = nuevoRol === 'administrador' ? 'administrador' : 'usuario';

    // Bloqueo explícito: el administrador principal nunca puede pasar a 'usuario'
    if (esAdminPrincipal(nombreUsuario) && rolNormalizado !== 'administrador') {
        if (mensajeGestionUsuarios) {
            mensajeGestionUsuarios.textContent = '🛡️ El administrador principal no puede cambiarse a usuario.';
        }
        renderizarTablaUsuariosAdmin();
        return;
    }

    const cuentas = obtenerCuentasIndividuales();
    const indice = cuentas.findIndex((c) => c.usuario === nombreUsuario);
    if (indice === -1) return;

    cuentas[indice].rol = rolNormalizado;
    localStorage.setItem(CLAVE_CUENTAS_LOGIN, JSON.stringify(cuentas));

    const sesionActual = obtenerSesionLoginActual();
    if (sesionActual && sesionActual.usuario === nombreUsuario) {
        localStorage.setItem(
            'sesion_proyecto',
            JSON.stringify({ usuario: sesionActual.usuario, rol: rolNormalizado })
        );
        if (typeof aplicarPermisosPorRol === 'function') {
            aplicarPermisosPorRol();
        }
    }

    if (mensajeGestionUsuarios) {
        mensajeGestionUsuarios.textContent = `🔄 Rol de "${nombreUsuario}" actualizado a "${rolNormalizado}".`;
    }
    renderizarTablaUsuariosAdmin();
}

// Abre la caja pidiendo la contraseña del administrador antes de eliminar un usuario
function solicitarConfirmacionEliminarUsuario(nombreUsuario) {
    if (!tienePermisoRegistrarUsuario()) return;
    if (typeof obtenerCuentasIndividuales !== 'function') return;

    const sesionActual = obtenerSesionLoginActual();
    if (sesionActual && sesionActual.usuario === nombreUsuario) {
        if (mensajeGestionUsuarios) {
            mensajeGestionUsuarios.textContent = '⚠️ No puedes eliminar el usuario con el que tienes sesión iniciada.';
        }
        return;
    }

    const cuentas = obtenerCuentasIndividuales();
    const cuentaObjetivo = cuentas.find((c) => c.usuario === nombreUsuario);
    if (!cuentaObjetivo) return;

    if (cuentaObjetivo.rol === 'administrador' || esAdminPrincipal(nombreUsuario)) {
        if (mensajeGestionUsuarios) {
            mensajeGestionUsuarios.textContent = '🛡️ Las cuentas con rol administrador no se pueden eliminar.';
        }
        return;
    }

    if (usuarioPendienteEliminar) usuarioPendienteEliminar.value = nombreUsuario;
    if (textoConfirmarEliminarUsuario) {
        textoConfirmarEliminarUsuario.textContent = `⚠️ Vas a eliminar al usuario "${nombreUsuario}". Esta acción no se puede deshacer.`;
    }
    if (inputClaveConfirmarEliminar) inputClaveConfirmarEliminar.value = '';
    if (mensajeGestionUsuarios) mensajeGestionUsuarios.textContent = '';
    if (cajaConfirmarEliminarUsuario) cajaConfirmarEliminarUsuario.style.display = 'block';
    if (inputClaveConfirmarEliminar) inputClaveConfirmarEliminar.focus();
}

// Oculta y limpia la caja de confirmación de eliminación
function cerrarConfirmacionEliminarUsuario() {
    if (usuarioPendienteEliminar) usuarioPendienteEliminar.value = '';
    if (inputClaveConfirmarEliminar) inputClaveConfirmarEliminar.value = '';
    if (cajaConfirmarEliminarUsuario) cajaConfirmarEliminarUsuario.style.display = 'none';
}

// Valida la contraseña del administrador conectado y elimina la cuenta individual
function confirmarEliminarUsuarioConClave() {
    if (!tienePermisoRegistrarUsuario()) return;
    if (typeof obtenerCuentasIndividuales !== 'function' || typeof CLAVE_CUENTAS_LOGIN === 'undefined') return;

    const nombreUsuario = (usuarioPendienteEliminar?.value || '').trim();
    const claveIngresada = inputClaveConfirmarEliminar?.value || '';
    if (!nombreUsuario) return;

    if (!claveIngresada) {
        if (mensajeGestionUsuarios) {
            mensajeGestionUsuarios.textContent = '⚠️ Ingresa tu contraseña de administrador para confirmar.';
        }
        inputClaveConfirmarEliminar?.focus();
        return;
    }

    const sesionActual = obtenerSesionLoginActual();
    const cuentas = obtenerCuentasIndividuales();
    const cuentaAdminActiva = cuentas.find(
        (c) => sesionActual && c.usuario === sesionActual.usuario && c.rol === 'administrador'
    );

    if (!cuentaAdminActiva || cuentaAdminActiva.clave !== claveIngresada) {
        if (mensajeGestionUsuarios) {
            mensajeGestionUsuarios.textContent = '❌ Contraseña de administrador incorrecta. No se eliminó el usuario.';
        }
        if (inputClaveConfirmarEliminar) {
            inputClaveConfirmarEliminar.value = '';
            inputClaveConfirmarEliminar.focus();
        }
        return;
    }

    const cuentaObjetivo = cuentas.find((c) => c.usuario === nombreUsuario);
    if (!cuentaObjetivo || cuentaObjetivo.rol === 'administrador' || esAdminPrincipal(nombreUsuario)) {
        cerrarConfirmacionEliminarUsuario();
        return;
    }

    const restantes = cuentas.filter((c) => c.usuario !== nombreUsuario);
    if (restantes.length === 0) {
        if (mensajeGestionUsuarios) {
            mensajeGestionUsuarios.textContent = '⚠️ Debe quedar al menos una cuenta registrada en el sistema.';
        }
        return;
    }

    localStorage.setItem(CLAVE_CUENTAS_LOGIN, JSON.stringify(restantes));
    cerrarConfirmacionEliminarUsuario();

    if (mensajeGestionUsuarios) {
        mensajeGestionUsuarios.textContent = `🗑️ Usuario "${nombreUsuario}" eliminado correctamente.`;
    }
    renderizarTablaUsuariosAdmin();
}

// Refresca la tabla de usuarios si el usuario actual es administrador
function refrescarPanelUsuariosSiEsAdmin() {
    if (typeof renderizarTablaUsuariosAdmin === 'function' && tienePermisoRegistrarUsuario()) {
        renderizarTablaUsuariosAdmin();
    }
}

if (btnGuardarUsuarioAdmin) {
    btnGuardarUsuarioAdmin.addEventListener('click', registrarUsuarioDesdeAdmin);
}

if (btnConfirmarEliminarUsuario) {
    btnConfirmarEliminarUsuario.addEventListener('click', confirmarEliminarUsuarioConClave);
}

if (btnCancelarEliminarUsuario) {
    btnCancelarEliminarUsuario.addEventListener('click', function () {
        cerrarConfirmacionEliminarUsuario();
        if (mensajeGestionUsuarios) mensajeGestionUsuarios.textContent = '';
    });
}

const botonPestanaAdmin = document.querySelector('.btn-pestana[data-seccion="secAdministradores"]');
if (botonPestanaAdmin) {
    botonPestanaAdmin.addEventListener('click', function () {
        refrescarPanelUsuariosSiEsAdmin();
    });
}

refrescarPanelUsuariosSiEsAdmin();

