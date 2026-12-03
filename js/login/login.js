// ============================================================================
// MÓDULO DE INICIO DE SESIÓN Y ROLES: js/login/login.js
// Garantiza la cuenta administradora principal (usuario: "Admin", contraseña:
// "Admin12345"), valida cuentas locales en localStorage, aplica permisos por
// rol y abre el Dashboard al ingresar sin quedar atrapado en el login.
// ============================================================================

const CLAVE_CUENTAS_LOGIN = 'app_cuentas_login';
const CLAVE_SESION_ACTIVA = 'app_sesion_activa';
const CLAVE_LOGIN_TESTEO_SESION = 'nexstock_login_testeo_autenticado';
const ADMIN_PRINCIPAL_USUARIO = 'Admin';
const ADMIN_PRINCIPAL_CLAVE = 'Admin12345';
const SECCION_INICIAL_LOGIN = 'secDashboard';
const TITULO_INICIAL_LOGIN = '📊 Dashboard';
const EXIGIR_LOGIN_AL_ABRIR_APP = true;

let autenticacionCompletadaEnSesion = false;

/**
 * Normaliza un nombre de usuario para comparaciones sin sensibilidad a mayúsculas.
 * @param {string} nombre
 * @returns {string}
 */
function normalizarUsuarioLogin(nombre) {
  return String(nombre || '').trim().toLowerCase();
}

/**
 * Obtiene las cuentas registradas y asegura que exista el administrador principal.
 * @returns {Array<Object>}
 */
function obtenerCuentasLogin() {
  let cuentas = [];
  try {
    const raw = localStorage.getItem(CLAVE_CUENTAS_LOGIN);
    const parsed = raw ? JSON.parse(raw) : [];
    cuentas = Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    cuentas = [];
  }

  const idxAdmin = cuentas.findIndex(
    c => normalizarUsuarioLogin(c.usuario) === normalizarUsuarioLogin(ADMIN_PRINCIPAL_USUARIO)
  );

  if (idxAdmin === -1) {
    cuentas.unshift({
      usuario: ADMIN_PRINCIPAL_USUARIO,
      clave: ADMIN_PRINCIPAL_CLAVE,
      rol: 'administrador',
      protegido: true
    });
    guardarCuentasLogin(cuentas);
  } else {
    cuentas[idxAdmin] = {
      ...cuentas[idxAdmin],
      usuario: ADMIN_PRINCIPAL_USUARIO,
      clave: cuentas[idxAdmin].clave || ADMIN_PRINCIPAL_CLAVE,
      rol: 'administrador',
      protegido: true
    };
  }

  return cuentas;
}

/**
 * Guarda el arreglo de cuentas en localStorage.
 * @param {Array<Object>} cuentas
 * @returns {boolean}
 */
function guardarCuentasLogin(cuentas) {
  try {
    localStorage.setItem(CLAVE_CUENTAS_LOGIN, JSON.stringify(cuentas));
    return true;
  } catch (_) {
    return false;
  }
}

/**
 * Obtiene la sesión activa almacenada en localStorage.
 * @returns {Object|null}
 */
function obtenerSesionActiva() {
  try {
    const raw = localStorage.getItem(CLAVE_SESION_ACTIVA);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.usuario ? parsed : null;
  } catch (_) {
    return null;
  }
}

/**
 * Guarda la sesión activa en localStorage.
 * @param {Object} sesion
 */
function guardarSesionActiva(sesion) {
  try {
    localStorage.setItem(CLAVE_SESION_ACTIVA, JSON.stringify(sesion));
  } catch (_) {
    // Ignorar errores de cuota de almacenamiento
  }
}

/**
 * Elimina la sesión activa en localStorage.
 */
function limpiarSesionActiva() {
  try {
    localStorage.removeItem(CLAVE_SESION_ACTIVA);
  } catch (_) {
    // Ignorar errores de almacenamiento
  }
}

/**
 * Marca que el usuario ya inició sesión en esta apertura del aplicativo.
 */
function marcarAutenticadoEnApertura() {
  autenticacionCompletadaEnSesion = true;
  try {
    sessionStorage.setItem(CLAVE_LOGIN_TESTEO_SESION, '1');
  } catch (_) {
    // Ignorar errores de sessionStorage
  }
}

/**
 * Limpia la marca de inicio de sesión de la apertura actual.
 */
function limpiarAutenticadoEnApertura() {
  autenticacionCompletadaEnSesion = false;
  try {
    sessionStorage.removeItem(CLAVE_LOGIN_TESTEO_SESION);
  } catch (_) {
    // Ignorar errores de sessionStorage
  }
}

/**
 * Indica si el usuario ya se autenticó en esta apertura del aplicativo.
 * @returns {boolean}
 */
function yaAutenticadoEnApertura() {
  if (autenticacionCompletadaEnSesion) return true;
  try {
    return sessionStorage.getItem(CLAVE_LOGIN_TESTEO_SESION) === '1';
  } catch (_) {
    return false;
  }
}

/**
 * Aplica los permisos de vista según el rol (usuario o administrador).
 * @param {string} rol
 */
function aplicarPermisosPorRol(rol) {
  const esAdmin = String(rol || '').toLowerCase() === 'administrador';
  const cajaRegistroAdmin = document.getElementById('cajaRegistroAdmin');
  const panelGestionUsuarios = document.getElementById('panelGestionUsuariosAdmin');
  const tarjetaPeligro = document.querySelector('.tarjeta-admin-peligro');

  if (cajaRegistroAdmin) {
    cajaRegistroAdmin.style.display = esAdmin ? 'block' : 'none';
  }
  if (panelGestionUsuarios) {
    panelGestionUsuarios.style.display = esAdmin ? 'block' : 'none';
  }
  if (tarjetaPeligro) {
    tarjetaPeligro.style.display = esAdmin ? 'block' : 'none';
  }
}

/**
 * Posiciona la aplicación en el Dashboard tras iniciar sesión y refresca sus datos.
 */
function abrirDashboardAlIngresar() {
  try {
    if (typeof window.activarSeccion === 'function') {
      window.activarSeccion(SECCION_INICIAL_LOGIN, TITULO_INICIAL_LOGIN, { abrirCrear: false });
    } else {
      document.querySelectorAll('.seccion').forEach(sec => sec.classList.remove('activa'));
      const secDash = document.getElementById(SECCION_INICIAL_LOGIN);
      if (secDash) secDash.classList.add('activa');

      document.querySelectorAll('.btn-pestana').forEach(btn => {
        btn.classList.toggle('activa', btn.dataset.seccion === SECCION_INICIAL_LOGIN);
      });

      const tituloEl = document.getElementById('tituloPantallaActual');
      if (tituloEl) tituloEl.textContent = TITULO_INICIAL_LOGIN;
    }
  } catch (err) {
    console.error('[Login] Error al activar Dashboard:', err);
  }

  try {
    if (typeof window.refrescarModuloDashboard === 'function') {
      window.refrescarModuloDashboard();
    }
  } catch (err) {
    console.error('[Login] Error al refrescar Dashboard:', err);
  }

  try {
    if (typeof window.refrescarModuloAdmin === 'function') {
      window.refrescarModuloAdmin();
    }
  } catch (err) {
    console.error('[Login] Error al refrescar Admin:', err);
  }
}

/**
 * Oculta el modal de login y abre el Dashboard con la cuenta autenticada.
 * @param {Object} cuenta
 */
function entrarAlSistemaConCuenta(cuenta) {
  const pantallaLogin = document.getElementById('pantallaLogin');
  const errorEl = document.getElementById('mensajeErrorLogin');

  marcarAutenticadoEnApertura();
  guardarSesionActiva({
    usuario: cuenta.usuario,
    rol: cuenta.rol || 'usuario',
    horaIngreso: new Date().toLocaleString()
  });

  if (errorEl) errorEl.textContent = '';
  if (pantallaLogin) {
    pantallaLogin.classList.remove('visible');
    pantallaLogin.style.display = 'none';
  }
  document.body.classList.remove('sin-scroll');

  aplicarPermisosPorRol(cuenta.rol);
  abrirDashboardAlIngresar();
}

/**
 * Muestra la pantalla de login y limpia la sesión activa.
 */
function mostrarPantallaLogin() {
  const pantallaLogin = document.getElementById('pantallaLogin');
  const formLogin = document.getElementById('formLoginClasico');
  const errorEl = document.getElementById('mensajeErrorLogin');

  limpiarSesionActiva();
  limpiarAutenticadoEnApertura();
  if (formLogin) formLogin.reset();
  if (errorEl) errorEl.textContent = '';

  if (pantallaLogin) {
    pantallaLogin.style.display = 'flex';
    pantallaLogin.classList.add('visible');
  }
  document.body.classList.add('sin-scroll');
}

/**
 * Procesa el intento de inicio de sesión con los valores actuales del formulario.
 */
function intentarInicioSesionDesdeFormulario() {
  const inputUsuario = document.getElementById('inputUsuarioLogin');
  const inputClave = document.getElementById('inputClaveLogin');
  const errorEl = document.getElementById('mensajeErrorLogin');

  const usuarioIngresado = normalizarUsuarioLogin(inputUsuario?.value);
  const claveIngresada = String(inputClave?.value || '');
  const cuentas = obtenerCuentasLogin();

  if (!usuarioIngresado || !claveIngresada) {
    if (errorEl) errorEl.textContent = 'Ingresa tu usuario y contraseña.';
    return;
  }

  const cuentaEncontrada = cuentas.find(
    c => normalizarUsuarioLogin(c.usuario) === usuarioIngresado && String(c.clave || '') === claveIngresada
  );

  if (!cuentaEncontrada) {
    if (errorEl) errorEl.textContent = 'Usuario o contraseña incorrectos.';
    return;
  }

  entrarAlSistemaConCuenta(cuentaEncontrada);
}

document.addEventListener('DOMContentLoaded', function () {
  obtenerCuentasLogin();

  const formLogin = document.getElementById('formLoginClasico');
  const btnSubmitLogin = document.getElementById('btnSubmitLogin');
  const btnCambiarRol = document.getElementById('btnCambiarRol');
  const pantallaLogin = document.getElementById('pantallaLogin');

  if (formLogin) {
    formLogin.addEventListener('submit', function (evento) {
      evento.preventDefault();
      evento.stopPropagation();
      intentarInicioSesionDesdeFormulario();
    });
  }

  if (btnSubmitLogin) {
    btnSubmitLogin.addEventListener('click', function (evento) {
      if (!formLogin) {
        evento.preventDefault();
        intentarInicioSesionDesdeFormulario();
      }
    });
  }

  if (btnCambiarRol) {
    btnCambiarRol.addEventListener('click', function () {
      mostrarPantallaLogin();
    });
  }

  const sesionPrevia = obtenerSesionActiva();
  const autenticadoEnEstaApertura = yaAutenticadoEnApertura();

  if (EXIGIR_LOGIN_AL_ABRIR_APP && !autenticadoEnEstaApertura) {
    mostrarPantallaLogin();
    return;
  }

  if (sesionPrevia) {
    if (pantallaLogin) {
      pantallaLogin.classList.remove('visible');
      pantallaLogin.style.display = 'none';
    }
    document.body.classList.remove('sin-scroll');
    aplicarPermisosPorRol(sesionPrevia.rol);
    abrirDashboardAlIngresar();
  } else if (pantallaLogin && pantallaLogin.classList.contains('visible')) {
    document.body.classList.add('sin-scroll');
  }
});

window.ADMIN_PRINCIPAL_USUARIO = ADMIN_PRINCIPAL_USUARIO;
window.ADMIN_PRINCIPAL_CLAVE = ADMIN_PRINCIPAL_CLAVE;
window.obtenerCuentasLogin = obtenerCuentasLogin;
window.guardarCuentasLogin = guardarCuentasLogin;
window.obtenerSesionActiva = obtenerSesionActiva;
window.aplicarPermisosPorRol = aplicarPermisosPorRol;
window.entrarAlSistemaConCuenta = entrarAlSistemaConCuenta;
window.abrirDashboardAlIngresar = abrirDashboardAlIngresar;
window.mostrarPantallaLogin = mostrarPantallaLogin;