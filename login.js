// ==========================================
// MÓDULO INDEPENDIENTE DE INICIO DE SESIÓN (USUARIO / ADMINISTRADOR)
// ==========================================

// >>> CAMBIA AQUÍ LA CONTRASEÑA DEL ADMINISTRADOR CUANDO LO NECESITES <<<
const CLAVE_ADMINISTRADOR = 'admin'; // Contraseña inicial del administrador

let rolActual = null; // Rol activo en memoria ('usuario', 'administrador' o null)

const pantallaLogin = document.getElementById('pantallaLogin'); // Pantalla inicial de selección de rol
const btnEntrarUsuario = document.getElementById('btnEntrarUsuario'); // Botón ingresar como usuario
const btnEntrarAdmin = document.getElementById('btnEntrarAdmin'); // Botón ingresar como administrador
const cajaClaveAdmin = document.getElementById('cajaClaveAdmin'); // Contenedor campo de contraseña
const inputClaveAdmin = document.getElementById('inputClaveAdmin'); // Campo contraseña
const btnConfirmarClaveAdmin = document.getElementById('btnConfirmarClaveAdmin'); // Botón validar contraseña
const mensajeErrorLogin = document.getElementById('mensajeErrorLogin'); // Mensaje de error
const btnCambiarRol = document.getElementById('btnCambiarRol'); // Botón cambiar de rol en menú lateral

const botonMenuAdmin = document.querySelector('.btn-pestana[data-seccion="secAdministradores"]'); // Botón Administradores en menú lateral
const seccionAdmin = document.getElementById('secAdministradores'); // Sección Administradores

function esAdministrador() { // Devuelve true si el rol activo es administrador
    return rolActual === 'administrador';
}

window.esAdministrador = esAdministrador; // Expone esAdministrador globalmente

function aplicarPermisosPorRol() { // Muestra u oculta opciones de administrador según el rol
    const adminActivo = esAdministrador(); // Evalúa rol actual

    if (botonMenuAdmin) { // Oculta o muestra opción Administradores en barra lateral
        botonMenuAdmin.style.display = adminActivo ? 'block' : 'none';
    }

    if (seccionAdmin && !adminActivo) { // Asegura que la sección admin no quede activa en modo usuario
        seccionAdmin.classList.remove('activa');
    }

    if (typeof renderizarDomiciliarios === 'function') { // Actualiza botones en tabla domiciliarios
        renderizarDomiciliarios();
    }

    if (typeof renderizarInventario === 'function') { // Actualiza botones en tabla inventario
        renderizarInventario();
    }

    if (typeof window.refrescarModuloAdmin === 'function' && adminActivo) { // Refresca contadores si es admin
        window.refrescarModuloAdmin();
    }

    if (typeof window.refrescarModuloDashboard === 'function') { // Refresca dashboard
        window.refrescarModuloDashboard();
    }
}

function mostrarAplicacionPrincipal(rolElegido) { // Entra a la aplicación con el rol seleccionado
    rolActual = rolElegido; // Guarda rol activo

    if (pantallaLogin) { // Oculta pantalla de login
        pantallaLogin.classList.remove('visible');
    }

    aplicarPermisosPorRol(); // Aplica permisos según rol

    if (typeof activarSeccion === 'function') { // Abre Historial de Órdenes como pantalla inicial
        activarSeccion('secOrdenes', {
            abrirCrearOrden: false,
            titulo: '🧾 Historial de Órdenes'
        });
    }
}

function mostrarPantallaLogin() { // Muestra pantalla inicial de selección de rol
    rolActual = null; // Limpia rol activo

    if (cajaClaveAdmin) { // Oculta caja de clave
        cajaClaveAdmin.classList.remove('visible');
    }

    if (inputClaveAdmin) { // Limpia input de clave
        inputClaveAdmin.value = '';
    }

    if (mensajeErrorLogin) { // Limpia mensaje de error
        mensajeErrorLogin.textContent = '';
    }

    if (typeof cambiarEstadoBarraLateral === 'function') { // Cierra barra lateral si estaba abierta
        cambiarEstadoBarraLateral(false);
    }

    if (pantallaLogin) { // Muestra pantalla login
        pantallaLogin.classList.add('visible');
    }
}

function validarClaveAdministrador() { // Valida clave ingresada para rol administrador
    if (!inputClaveAdmin) return;

    const claveIngresada = inputClaveAdmin.value.trim(); // Lee clave ingresada

    // >>> COMPARA CONTRA CLAVE_ADMINISTRADOR (DEFINIDA ARRIBA COMO 'admin') <<<
    if (claveIngresada === CLAVE_ADMINISTRADOR) { // Si coincide
        if (mensajeErrorLogin) {
            mensajeErrorLogin.textContent = '';
        }
        inputClaveAdmin.value = ''; // Limpia campo
        mostrarAplicacionPrincipal('administrador'); // Entra como administrador
    } else { // Si no coincide
        if (mensajeErrorLogin) {
            mensajeErrorLogin.textContent = '❌ Contraseña incorrecta. Inténtalo de nuevo.';
        }
        inputClaveAdmin.focus(); // Devuelve foco al campo
    }
}

if (btnEntrarUsuario) { // Clic en botón Usuario
    btnEntrarUsuario.addEventListener('click', function () {
        mostrarAplicacionPrincipal('usuario');
    });
}

if (btnEntrarAdmin) { // Clic en botón Administrador
    btnEntrarAdmin.addEventListener('click', function () {
        if (cajaClaveAdmin) {
            cajaClaveAdmin.classList.add('visible');
        }
        if (mensajeErrorLogin) {
            mensajeErrorLogin.textContent = '';
        }
        if (inputClaveAdmin) {
            inputClaveAdmin.value = '';
            inputClaveAdmin.focus();
        }
    });
}

if (btnConfirmarClaveAdmin) { // Clic en confirmar clave
    btnConfirmarClaveAdmin.addEventListener('click', function () {
        validarClaveAdministrador();
    });
}

if (inputClaveAdmin) { // Enter dentro del campo clave
    inputClaveAdmin.addEventListener('keydown', function (evento) {
        if (evento.key === 'Enter') {
            evento.preventDefault();
            validarClaveAdministrador();
        }
    });
}

if (btnCambiarRol) { // Clic en cambiar de rol
    btnCambiarRol.addEventListener('click', function () {
        mostrarPantallaLogin();
    });
}

mostrarPantallaLogin(); // Inicia mostrando la selección de rol