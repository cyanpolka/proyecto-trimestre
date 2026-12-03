// ============================================================================
// MÓDULO DE ACCESO Y SESIÓN POR ROL Y VENTANAS: js/login/login.js
// Gestiona la pantalla de login clásica (usuario + contraseña), garantiza el
// usuario administrador por defecto (Admin / Admin12345) y expone el rol
// activo y las ventanas permitidas a los demás módulos.
// ============================================================================

const CLAVE_USUARIOS_REGISTRADOS = 'nexstock_usuarios_registrados';
const CLAVE_SESION_ACTIVA = 'nexstock_sesion_activa';
const CLAVE_ROL_LEGADO = 'nexstock_rol_activo';

const USUARIO_ADMIN_DEFECTO = {
  usuario: 'Admin',
  clave: 'Admin12345',
  rol: 'administrador',
  protegido: true
};

const TODAS_LAS_VISTAS = [
  'secDashboard',
  'secOrdenes',
  'crearOrden',
  'secClientes',
  'secInventario',
  'secDomiciliarios',
  'secAdministradores'
];

function normalizarVistasPermitidas(vistas, rol) {
  if (rol === 'administrador' && (!Array.isArray(vistas) || vistas.length === 0)) {
    return [...TODAS_LAS_VISTAS];
  }
  if (!Array.isArray(vistas)) {
    return rol === 'administrador' ? [...TODAS_LAS_VISTAS] : ['secDashboard'];
  }
  return vistas.filter(v => TODAS_LAS_VISTAS.includes(v));
}

function asegurarAdminPorDefecto(lista) {
  const base = Array.isArray(lista) ? [...lista] : [];
  const idxAdmin = base.findIndex(
    u => u && String(u.usuario || '').toLowerCase() === USUARIO_ADMIN_DEFECTO.usuario.toLowerCase()
  );

  if (idxAdmin === -1) {
    base.unshift({
      ...USUARIO_ADMIN_DEFECTO,
      vistasPermitidas: [...TODAS_LAS_VISTAS]
    });
    return base;
  }

  base[idxAdmin] = {
    ...base[idxAdmin],
    usuario: USUARIO_ADMIN_DEFECTO.usuario,
    clave: base[idxAdmin].clave || USUARIO_ADMIN_DEFECTO.clave,
    rol: 'administrador',
    protegido: true,
    vistasPermitidas: [...TODAS_LAS_VISTAS]
  };
  return base;
}

function obtenerUsuariosRegistrados() {
  try {
    const raw = localStorage.getItem(CLAVE_USUARIOS_REGISTRADOS);
    const parsed = raw ? JSON.parse(raw) : [];
    const conAdmin = asegurarAdminPorDefecto(parsed);
    if (!raw || JSON.stringify(conAdmin) !== JSON.stringify(parsed)) {
      localStorage.setItem(CLAVE_USUARIOS_REGISTRADOS, JSON.stringify(conAdmin));
    }
    return conAdmin;
  } catch (error) {
    return asegurarAdminPorDefecto([]);
  }
}

function guardarUsuariosRegistrados(lista) {
  const conAdmin = asegurarAdminPorDefecto(lista);
  localStorage.setItem(CLAVE_USUARIOS_REGISTRADOS, JSON.stringify(conAdmin));
}

function obtenerSesionActiva() {
  try {
    const raw = sessionStorage.getItem(CLAVE_SESION_ACTIVA);
    if (!raw) return null;
    const sesion = JSON.parse(raw);
    if (!sesion || !sesion.usuario || !sesion.rol) return null;
    return {
      ...sesion,
      vistasPermitidas: normalizarVistasPermitidas(sesion.vistasPermitidas, sesion.rol)
    };
  } catch (error) {
    return null;
  }
}

function establecerSesionActiva(sesion) {
  if (!sesion) {
    sessionStorage.removeItem(CLAVE_SESION_ACTIVA);
    localStorage.removeItem(CLAVE_ROL_LEGADO);
    return;
  }
  const sesionNormalizada = {
    usuario: sesion.usuario,
    rol: sesion.rol,
    vistasPermitidas: normalizarVistasPermitidas(sesion.vistasPermitidas, sesion.rol)
  };
  sessionStorage.setItem(CLAVE_SESION_ACTIVA, JSON.stringify(sesionNormalizada));
  localStorage.setItem(CLAVE_ROL_LEGADO, sesionNormalizada.rol);
}

let sesionActual = obtenerSesionActiva();
let rolActual = sesionActual ? sesionActual.rol : null;

const pantallaLogin = document.getElementById('pantallaLogin');
const formLoginClasico = document.getElementById('formLoginClasico');
const inputUsuarioLogin = document.getElementById('inputUsuarioLogin');
const inputClaveLogin = document.getElementById('inputClaveLogin');
const mensajeErrorLogin = document.getElementById('mensajeErrorLogin');
const btnCambiarRol = document.getElementById('btnCambiarRol');

function esAdministrador() {
  return rolActual === 'administrador';
}

function obtenerVistasPermitidasActuales() {
  if (!sesionActual) return [];
  return normalizarVistasPermitidas(sesionActual.vistasPermitidas, sesionActual.rol);
}

function tienePermisoVista(claveVista) {
  if (!sesionActual) return false;
  if (sesionActual.rol === 'administrador' && !Array.isArray(sesionActual.vistasPermitidas)) {
    return true;
  }
  const permitidas = obtenerVistasPermitidasActuales();
  return permitidas.includes(claveVista);
}

function aplicarPermisosPorRol() {
  const admin = esAdministrador();

  const cajaRegistroAdmin = document.getElementById('cajaRegistroAdmin');
  if (cajaRegistroAdmin) {
    cajaRegistroAdmin.style.display = admin ? 'block' : 'none';
  }

  const panelGestionUsuarios = document.getElementById('panelGestionUsuariosAdmin');
  if (panelGestionUsuarios) {
    panelGestionUsuarios.style.display = admin ? 'block' : 'none';
  }

  const tarjetaPeligro = document.querySelector('.tarjeta-admin-peligro');
  if (tarjetaPeligro) {
    tarjetaPeligro.style.display = admin ? 'block' : 'none';
  }

  if (typeof window.aplicarPermisosVentanasUI === 'function') {
    window.aplicarPermisosVentanasUI();
  }

  if (typeof window.renderizarTablaStockInventario === 'function') {
    window.renderizarTablaStockInventario();
  }
  if (typeof window.refrescarModuloProveedores === 'function') {
    window.refrescarModuloProveedores();
  }
  if (typeof window.refrescarModuloAdmin === 'function') {
    window.refrescarModuloAdmin();
  }
}

function mostrarPantallaLogin() {
  if (pantallaLogin) {
    pantallaLogin.classList.add('visible');
  }
  if (inputUsuarioLogin) inputUsuarioLogin.value = '';
  if (inputClaveLogin) inputClaveLogin.value = '';
  if (mensajeErrorLogin) mensajeErrorLogin.textContent = '';
  setTimeout(() => {
    inputUsuarioLogin?.focus();
  }, 50);
}

function ocultarPantallaLogin() {
  if (pantallaLogin) {
    pantallaLogin.classList.remove('visible');
  }
}

function iniciarSesionConUsuario(registroUsuario) {
  sesionActual = {
    usuario: registroUsuario.usuario,
    rol: registroUsuario.rol,
    vistasPermitidas: normalizarVistasPermitidas(registroUsuario.vistasPermitidas, registroUsuario.rol)
  };
  rolActual = registroUsuario.rol;
  establecerSesionActiva(sesionActual);
  ocultarPantallaLogin();
  aplicarPermisosPorRol();

  if (typeof window.irAPrimeraVistaPermitida === 'function') {
    window.irAPrimeraVistaPermitida();
  }
}

if (formLoginClasico) {
  formLoginClasico.addEventListener('submit', function (evento) {
    evento.preventDefault();

    const usuarioIngresado = (inputUsuarioLogin?.value || '').trim();
    const claveIngresada = inputClaveLogin?.value || '';

    if (!usuarioIngresado || !claveIngresada) {
      if (mensajeErrorLogin) {
        mensajeErrorLogin.textContent = 'Por favor ingresa usuario y contraseña.';
      }
      return;
    }

    const usuarios = obtenerUsuariosRegistrados();
    let encontrado = usuarios.find(
      u => u.usuario.toLowerCase() === usuarioIngresado.toLowerCase() && u.clave === claveIngresada
    );

    if (
      !encontrado &&
      usuarioIngresado.toLowerCase() === USUARIO_ADMIN_DEFECTO.usuario.toLowerCase() &&
      claveIngresada === USUARIO_ADMIN_DEFECTO.clave
    ) {
      encontrado = {
        ...USUARIO_ADMIN_DEFECTO,
        vistasPermitidas: [...TODAS_LAS_VISTAS]
      };
      guardarUsuariosRegistrados(usuarios);
    }

    if (!encontrado) {
      if (mensajeErrorLogin) {
        mensajeErrorLogin.textContent = 'Usuario o contraseña incorrectos.';
      }
      return;
    }

    if (mensajeErrorLogin) {
      mensajeErrorLogin.textContent = '';
    }
    iniciarSesionConUsuario(encontrado);
  });
}

if (btnCambiarRol) {
  btnCambiarRol.addEventListener('click', function () {
    sesionActual = null;
    rolActual = null;
    establecerSesionActiva(null);
    if (typeof window.cerrarMenuLateral === 'function') {
      window.cerrarMenuLateral();
    }
    mostrarPantallaLogin();
  });
}

window.TODAS_LAS_VISTAS = TODAS_LAS_VISTAS;
window.esAdministrador = esAdministrador;
window.tienePermisoVista = tienePermisoVista;
window.obtenerVistasPermitidasActuales = obtenerVistasPermitidasActuales;
window.normalizarVistasPermitidas = normalizarVistasPermitidas;
window.obtenerUsuariosRegistrados = obtenerUsuariosRegistrados;
window.guardarUsuariosRegistrados = guardarUsuariosRegistrados;
window.aplicarPermisosPorRol = aplicarPermisosPorRol;

if (sesionActual) {
  ocultarPantallaLogin();
  aplicarPermisosPorRol();
} else {
  mostrarPantallaLogin();
}