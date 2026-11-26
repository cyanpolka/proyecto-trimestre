// ==========================================
// MÓDULO INDEPENDIENTE DE INICIO DE SESIÓN (USUARIO / ADMINISTRADOR)
// ==========================================

// >>> CAMBIA AQUÍ LA CONTRASEÑA DEL ADMINISTRADOR CUANDO LO NECESITES <<<
const CLAVE_ADMINISTRADOR = 'admin'; // Define la clave de acceso para el rol administrador

let rolActual = null; // Almacena el rol activo en memoria ('usuario', 'administrador' o null)

const pantallaLogin = document.getElementById('pantallaLogin'); // Obtiene la pantalla inicial de selección de rol
const btnEntrarUsuario = document.getElementById('btnEntrarUsuario'); // Obtiene el botón para entrar como usuario
const btnEntrarAdmin = document.getElementById('btnEntrarAdmin'); // Obtiene el botón para desplegar acceso de administrador
const cajaClaveAdmin = document.getElementById('cajaClaveAdmin'); // Obtiene el contenedor del campo de contraseña
const inputClaveAdmin = document.getElementById('inputClaveAdmin'); // Obtiene el campo de texto para escribir la contraseña
const btnConfirmarClaveAdmin = document.getElementById('btnConfirmarClaveAdmin'); // Obtiene el botón para validar la clave
const mensajeErrorLogin = document.getElementById('mensajeErrorLogin'); // Obtiene el párrafo para mostrar errores de clave
const btnCambiarRol = document.getElementById('btnCambiarRol'); // Obtiene el botón de la barra lateral para cambiar de rol

const botonMenuAdmin = document.querySelector('.btn-pestana[data-seccion="secAdministradores"]'); // Obtiene la opción Administradores del menú lateral
const seccionAdmin = document.getElementById('secAdministradores'); // Obtiene la sección completa de Administradores

function esAdministrador() { // Indica si la sesión actual pertenece a un administrador
    return rolActual === 'administrador'; // Devuelve true solo cuando el rol activo es 'administrador'
}

window.esAdministrador = esAdministrador; // Expone esAdministrador en window para que otros módulos consulten el rol

function aplicarPermisosPorRol() { // Muestra u oculta las opciones de administrador según el rol activo
    const adminActivo = esAdministrador(); // Evalúa una sola vez si está activo el rol administrador

    if (botonMenuAdmin) { // Verifica si existe el botón de Administradores en el menú lateral
        botonMenuAdmin.style.display = adminActivo ? 'block' : 'none'; // Oculta el botón si es usuario; lo muestra si es admin
    }

    if (seccionAdmin && !adminActivo) { // Si no es administrador, asegura que la sección de admin quede oculta
        seccionAdmin.classList.remove('activa'); // Quita la clase activa de la sección de administradores
    }

    if (typeof renderizarDomiciliarios === 'function') { // Verifica si existe la función que dibuja domiciliarios
        renderizarDomiciliarios(); // Vuelve a dibujar la tabla para aplicar permisos de botones de admin
    }

    if (typeof renderizarInventario === 'function') { // Verifica si existe la función que dibuja inventario
        renderizarInventario(); // Vuelve a dibujar el inventario para aplicar permisos de edición
    }

    if (typeof window.refrescarModuloAdmin === 'function' && adminActivo) { // Verifica si existe el refresco del panel admin
        window.refrescarModuloAdmin(); // Actualiza los contadores de la base de datos en la vista de administrador
    }
}

function mostrarAplicacionPrincipal(rolElegido) { // Registra el rol, oculta el login y abre el historial de órdenes
    rolActual = rolElegido; // Guarda en memoria el rol seleccionado ('usuario' o 'administrador')

    if (pantallaLogin) { // Verifica si existe la pantalla de login
        pantallaLogin.classList.remove('visible'); // Oculta la pantalla inicial de inicio de sesión
    }

    aplicarPermisosPorRol(); // Aplica las restricciones o permisos correspondientes al rol elegido

    if (typeof activarSeccion === 'function') { // Verifica si está disponible la función de navegación
        activarSeccion('secOrdenes', { // Abre el historial de órdenes como pantalla de título
            abrirCrearOrden: false, // Mantiene cerrado el formulario de crear orden al iniciar
            titulo: '🧾 Historial de Órdenes' // Establece el título superior en Historial de Órdenes
        });
    }
}

function mostrarPantallaLogin() { // Vuelve a mostrar la pantalla de selección de rol (Usuario / Administrador)
    rolActual = null; // Limpia el rol activo al regresar a la pantalla de acceso

    if (cajaClaveAdmin) { // Verifica si existe la caja de contraseña
        cajaClaveAdmin.classList.remove('visible'); // Oculta el campo de contraseña hasta volver a elegir Administrador
    }

    if (inputClaveAdmin) { // Verifica si existe el input de contraseña
        inputClaveAdmin.value = ''; // Limpia cualquier texto escrito previamente en la contraseña
    }

    if (mensajeErrorLogin) { // Verifica si existe el mensaje de error
        mensajeErrorLogin.textContent = ''; // Borra mensajes de error anteriores
    }

    if (typeof cambiarEstadoBarraLateral === 'function') { // Verifica si existe la función de la barra lateral
        cambiarEstadoBarraLateral(false); // Cierra la barra lateral antes de mostrar la pantalla de acceso
    }

    if (pantallaLogin) { // Verifica si existe la pantalla de login
        pantallaLogin.classList.add('visible'); // Muestra la pantalla inicial con las opciones Usuario y Administrador
    }
}

function validarClaveAdministrador() { // Comprueba la contraseña ingresada para entrar como Administrador
    if (!inputClaveAdmin) return; // Detiene la ejecución si no existe el campo de contraseña

    const claveIngresada = inputClaveAdmin.value.trim(); // Lee y recorta espacios de la contraseña escrita

    // >>> AQUÍ SE COMPARA CONTRA CLAVE_ADMINISTRADOR (DEFINIDA ARRIBA COMO 'admin') <<<
    if (claveIngresada === CLAVE_ADMINISTRADOR) { // Compara la clave escrita con la contraseña configurada
        if (mensajeErrorLogin) { // Verifica si existe el elemento de mensaje
            mensajeErrorLogin.textContent = ''; // Limpia cualquier mensaje de error previo
        }
        inputClaveAdmin.value = ''; // Limpia el campo de contraseña por seguridad visual
        mostrarAplicacionPrincipal('administrador'); // Entra a la aplicación con permisos de administrador
    } else { // Si la contraseña no coincide
        if (mensajeErrorLogin) { // Verifica si existe el elemento de mensaje
            mensajeErrorLogin.textContent = '❌ Contraseña incorrecta. Inténtalo de nuevo.'; // Informa al usuario el error
        }
        inputClaveAdmin.focus(); // Devuelve el foco al campo de contraseña para reintentar
    }
}

if (btnEntrarUsuario) { // Verifica si existe el botón de entrar como usuario
    btnEntrarUsuario.addEventListener('click', function () { // Escucha el clic en el botón Usuario
        mostrarAplicacionPrincipal('usuario'); // Ingresa directamente como usuario normal sin pedir clave
    });
}

if (btnEntrarAdmin) { // Verifica si existe el botón de entrar como administrador
    btnEntrarAdmin.addEventListener('click', function () { // Escucha el clic en el botón Administrador
        if (cajaClaveAdmin) { // Verifica si existe la caja de contraseña
            cajaClaveAdmin.classList.add('visible'); // Muestra el campo para escribir la contraseña de administrador
        }
        if (mensajeErrorLogin) { // Verifica si existe el mensaje de error
            mensajeErrorLogin.textContent = ''; // Limpia mensajes de error anteriores
        }
        if (inputClaveAdmin) { // Verifica si existe el campo de contraseña
            inputClaveAdmin.value = ''; // Deja el campo limpio
            inputClaveAdmin.focus(); // Coloca el cursor dentro del campo de contraseña
        }
    });
}

if (btnConfirmarClaveAdmin) { // Verifica si existe el botón para confirmar la clave
    btnConfirmarClaveAdmin.addEventListener('click', function () { // Escucha el clic en el botón de confirmar clave
        validarClaveAdministrador(); // Ejecuta la validación de la contraseña del administrador
    });
}

if (inputClaveAdmin) { // Verifica si existe el input de contraseña
    inputClaveAdmin.addEventListener('keydown', function (evento) { // Escucha teclas presionadas dentro del campo clave
        if (evento.key === 'Enter') { // Si el usuario presiona Enter dentro del campo de contraseña
            evento.preventDefault(); // Evita comportamientos por defecto del navegador
            validarClaveAdministrador(); // Valida la contraseña de inmediato al pulsar Enter
        }
    });
}

if (btnCambiarRol) { // Verifica si existe el botón de cambiar de rol en la barra lateral
    btnCambiarRol.addEventListener('click', function () { // Escucha el clic para cambiar de rol
        mostrarPantallaLogin(); // Regresa a la pantalla inicial para elegir Usuario o Administrador
    });
}

mostrarPantallaLogin(); // Muestra la pantalla de selección de rol al cargar la aplicación