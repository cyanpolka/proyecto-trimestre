// ==========================================
// MÓDULO DE INICIO DE SESIÓN CLÁSICO Y PERMISOS POR ROL
// (Solicita usuario y contraseña en cada ejecución)
// ==========================================

const CLAVE_CUENTAS_LOGIN = 'cuentas_proyecto'; // Clave en localStorage donde se guardan las cuentas individuales
const CLAVE_SESION_LOGIN = 'sesion_proyecto'; // Clave en localStorage para el usuario activo durante la ejecución actual
const CLAVE_SECCION_ACTIVA = 'seccion_activa_proyecto'; // Clave en localStorage para recordar la última sección abierta

// CONFIGURACIÓN INICIAL POR DEFECTO
const USUARIO_ADMIN_PRINCIPAL = 'Admin'; // Usuario administrador principal por defecto
const CLAVE_ADMIN_PRINCIPAL_INICIAL = 'Admin12345'; // Contraseña inicial por defecto del administrador principal

let rolActual = null; // Guarda en memoria el rol activo ('administrador', 'usuario' o null)
let usuarioActual = null; // Guarda en memoria el nombre del usuario activo (o null)

const pantallaLogin = document.getElementById('pantallaLogin'); // Contenedor de la pantalla de inicio de sesión
const formLoginClasico = document.getElementById('formLoginClasico'); // Formulario de usuario y contraseña
const inputUsuarioLogin = document.getElementById('inputUsuarioLogin'); // Campo de nombre de usuario
const inputClaveLogin = document.getElementById('inputClaveLogin'); // Campo de contraseña
const mensajeErrorLogin = document.getElementById('mensajeErrorLogin'); // Párrafo para mensajes de error de login
const btnCambiarRol = document.getElementById('btnCambiarRol'); // Botón para cerrar sesión / cambiar de cuenta

const botonMenuAdmin = document.querySelector('.btn-pestana[data-seccion="secAdministradores"]'); // Botón de Administradores en el menú lateral
const seccionAdmin = document.getElementById('secAdministradores'); // Sección de Administradores

function esAdministradorPrincipal(nombreUsuario) {
    return String(nombreUsuario || '').trim().toLowerCase() === USUARIO_ADMIN_PRINCIPAL.toLowerCase();
}

window.USUARIO_ADMIN_PRINCIPAL = USUARIO_ADMIN_PRINCIPAL;
window.esAdministradorPrincipal = esAdministradorPrincipal;

function obtenerCuentasBase() {
    return [
        { usuario: USUARIO_ADMIN_PRINCIPAL, clave: CLAVE_ADMIN_PRINCIPAL_INICIAL, rol: 'administrador' },
        { usuario: 'Enrique', clave: '1234', rol: 'usuario' }
    ];
}

function inicializarCuentasIndividuales() {
    const cuentasBase = obtenerCuentasBase();
    const raw = localStorage.getItem(CLAVE_CUENTAS_LOGIN);

    if (!raw) {
        localStorage.setItem(CLAVE_CUENTAS_LOGIN, JSON.stringify(cuentasBase));
        return;
    }

    try {
        const existentes = JSON.parse(raw);
        if (!Array.isArray(existentes) || existentes.length === 0) {
            localStorage.setItem(CLAVE_CUENTAS_LOGIN, JSON.stringify(cuentasBase));
            return;
        }

        const tieneAdmin = existentes.some((c) => esAdministradorPrincipal(c.usuario));
        if (!tieneAdmin) {
            existentes.unshift(cuentasBase[0]);
            localStorage.setItem(CLAVE_CUENTAS_LOGIN, JSON.stringify(existentes));
        }
    } catch (error) {
        localStorage.setItem(CLAVE_CUENTAS_LOGIN, JSON.stringify(cuentasBase));
    }
}

function obtenerCuentasIndividuales() {
    inicializarCuentasIndividuales();
    try {
        const parsed = JSON.parse(localStorage.getItem(CLAVE_CUENTAS_LOGIN));
        return Array.isArray(parsed) ? parsed : obtenerCuentasBase();
    } catch (error) {
        return obtenerCuentasBase();
    }
}

function esAdministrador() {
    return rolActual === 'administrador';
}

window.esAdministrador = esAdministrador;

function aplicarPermisosPorRol() {
    const adminActivo = esAdministrador();

    try {
        if (typeof renderizarTablaUsuariosAdmin === 'function' && adminActivo) {
            renderizarTablaUsuariosAdmin();
        }
    } catch (e) {
        console.error('Error al renderizar tabla de usuarios:', e);
    }

    if (botonMenuAdmin) {
        botonMenuAdmin.style.display = adminActivo ? 'block' : 'none';
    }

    if (seccionAdmin && !adminActivo) {
        seccionAdmin.classList.remove('activa');
    }

    const elementosAdmin = document.querySelectorAll('.solo-admin');
    elementosAdmin.forEach((el) => {
        if ('disabled' in el) {
            el.disabled = !adminActivo;
        }
        el.classList.toggle('bloqueado-rol', !adminActivo);
    });

    try {
        if (typeof renderizarDomiciliarios === 'function') {
            renderizarDomiciliarios();
        }
    } catch (e) {
        console.error('Error al renderizar domiciliarios:', e);
    }

    try {
        if (typeof renderizarInventario === 'function') {
            renderizarInventario();
        }
    } catch (e) {
        console.error('Error al renderizar inventario:', e);
    }

    try {
        if (typeof window.refrescarModuloAdmin === 'function' && adminActivo) {
            window.refrescarModuloAdmin();
        }
    } catch (e) {
        console.error('Error al refrescar módulo admin:', e);
    }

    try {
        if (typeof window.refrescarModuloDashboard === 'function') {
            window.refrescarModuloDashboard();
        }
    } catch (e) {
        console.error('Error al refrescar módulo dashboard:', e);
    }
}

function guardarSeccionActiva(idSeccion) {
    if (!idSeccion) return;
    try {
        localStorage.setItem(CLAVE_SECCION_ACTIVA, idSeccion);
    } catch (error) {
        // Continúa sin interrumpir la navegación
    }
}

function obtenerSeccionInicialPorRol() {
    return 'secOrdenes';
}

function obtenerTituloPorSeccion(idSeccion) {
    if (idSeccion === 'secInventario') {
        const editorVisible = document.getElementById('vistaInvEditor')?.style.display === 'block';
        return editorVisible ? '🛠️ Inventario — Registrar y Movimientos' : '📦 Inventario — Productos';
    }
    const boton = document.querySelector(`.btn-pestana[data-seccion="${idSeccion}"]`);
    return boton?.getAttribute('data-titulo') || '🧾 Historial de Órdenes';
}

function mostrarAplicacionPrincipal(cuenta) {
    usuarioActual = cuenta.usuario;
    rolActual = cuenta.rol;

    // Guarda temporalmente la sesión activa mientras la pestaña esté abierta
    // (se borra automáticamente en la próxima ejecución)
    try {
        localStorage.setItem(
            CLAVE_SESION_LOGIN,
            JSON.stringify({ usuario: cuenta.usuario, rol: cuenta.rol })
        );
    } catch (e) {
        console.error('Error al registrar sesión activa:', e);
    }

    // Oculta la pantalla de login de forma garantizada
    const elLogin = document.getElementById('pantallaLogin') || pantallaLogin;
    if (elLogin) {
        elLogin.classList.remove('visible');
        elLogin.style.setProperty('display', 'none', 'important');
        elLogin.setAttribute('aria-hidden', 'true');
    }

    // Asegura que la estructura principal del sistema sea visible
    const barraSup = document.querySelector('.barra-superior');
    const contPrincipal = document.querySelector('.contenedor');
    if (barraSup) barraSup.style.display = '';
    if (contPrincipal) contPrincipal.style.display = '';

    aplicarPermisosPorRol();

    const seccionInicial = obtenerSeccionInicialPorRol();
    try {
        if (typeof activarSeccion === 'function') {
            activarSeccion(seccionInicial, {
                titulo: obtenerTituloPorSeccion(seccionInicial)
            });
        } else {
            document.querySelectorAll('.seccion').forEach((s) => s.classList.remove('activa'));
            const secObj = document.getElementById(seccionInicial);
            if (secObj) {
                secObj.style.display = '';
                secObj.classList.add('activa');
            }
        }
    } catch (e) {
        console.error('Error al activar sección inicial:', e);
    }

    try {
        if (typeof window.refrescarModuloDashboard === 'function') {
            window.refrescarModuloDashboard();
        }
    } catch (e) {
        console.error('Error al refrescar dashboard:', e);
    }
}

function mostrarPantallaLogin() {
    rolActual = null;
    usuarioActual = null;
    localStorage.removeItem(CLAVE_SESION_LOGIN);

    const elUsuario = document.getElementById('inputUsuarioLogin') || inputUsuarioLogin;
    const elClave = document.getElementById('inputClaveLogin') || inputClaveLogin;
    const elError = document.getElementById('mensajeErrorLogin') || mensajeErrorLogin;

    if (elUsuario) elUsuario.value = '';
    if (elClave) elClave.value = '';
    if (elError) elError.textContent = '';

    if (typeof cajaRegistroUsuario !== 'undefined' && cajaRegistroUsuario) {
        cajaRegistroUsuario.style.display = 'none';
    }

    if (typeof mensajeRegistroLogin !== 'undefined' && mensajeRegistroLogin) {
        mensajeRegistroLogin.textContent = '';
    }

    if (typeof cambiarEstadoBarraLateral === 'function') {
        cambiarEstadoBarraLateral(false);
    }

    const elLogin = document.getElementById('pantallaLogin') || pantallaLogin;
    if (elLogin) {
        elLogin.style.removeProperty('display');
        elLogin.classList.add('visible');
        elLogin.setAttribute('aria-hidden', 'false');
    }

    if (elUsuario) {
        elUsuario.focus();
    }
}

function manejarLoginClasico(evento) {
    if (evento) evento.preventDefault();

    const elUsuario = document.getElementById('inputUsuarioLogin') || inputUsuarioLogin;
    const elClave = document.getElementById('inputClaveLogin') || inputClaveLogin;
    const elError = document.getElementById('mensajeErrorLogin') || mensajeErrorLogin;

    const usuarioIngresado = (elUsuario?.value || '').trim();
    const claveIngresada = elClave?.value || '';

    if (!usuarioIngresado || !claveIngresada) {
        if (elError) {
            elError.textContent = '⚠️ Ingresa tu usuario y contraseña.';
        }
        return;
    }

    const cuentas = obtenerCuentasIndividuales();
    const cuentaEncontrada = cuentas.find(
        (c) =>
            String(c.usuario || '').trim().toLowerCase() === usuarioIngresado.toLowerCase() &&
            c.clave === claveIngresada
    );

    if (!cuentaEncontrada) {
        if (elError) {
            elError.textContent = '❌ Usuario o contraseña incorrectos.';
        }
        if (elClave) {
            elClave.value = '';
            elClave.focus();
        }
        return;
    }

    if (elError) {
        elError.textContent = '';
    }

    mostrarAplicacionPrincipal(cuentaEncontrada);
}

// Fuerza siempre la pantalla de inicio de sesión al arrancar o recargar la aplicación
function iniciarSiempreConLogin() {
    inicializarCuentasIndividuales();
    localStorage.removeItem(CLAVE_SESION_LOGIN);
    mostrarPantallaLogin();
}

const formLoginActual = document.getElementById('formLoginClasico') || formLoginClasico;
if (formLoginActual) {
    formLoginActual.addEventListener('submit', manejarLoginClasico);
}

const btnCambiarRolActual = document.getElementById('btnCambiarRol') || btnCambiarRol;
if (btnCambiarRolActual) {
    btnCambiarRolActual.addEventListener('click', function () {
        mostrarPantallaLogin();
    });
}

document.querySelectorAll('.btn-pestana[data-seccion]').forEach((boton) => {
    boton.addEventListener('click', function () {
        const seccionDestino = boton.getAttribute('data-seccion');
        guardarSeccionActiva(seccionDestino);
    });
});

window.addEventListener('beforeunload', function (evento) {
    localStorage.removeItem(CLAVE_SESION_LOGIN);
    if (!rolActual) return;
    evento.preventDefault();
    evento.returnValue = '';
});

if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', iniciarSiempreConLogin);
} else {
    iniciarSiempreConLogin();
}