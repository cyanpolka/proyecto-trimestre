// ==========================================
// MÓDULO DE ADMINISTRADORES Y LIMPIEZA TOTAL
// ==========================================

const btnLimpiarBaseDatos = document.getElementById('btnLimpiarBaseDatos'); // Botón rojo limpiar base de datos
const spanCountDomiciliarios = document.getElementById('adminCountDomiciliarios'); // Contador domiciliarios
const spanCountProductos = document.getElementById('adminCountProductos'); // Contador productos
const spanCountMovimientos = document.getElementById('adminCountMovimientos'); // Contador movimientos
const spanCountOrdenes = document.getElementById('adminCountOrdenes'); // Contador órdenes

function actualizarContadoresAdmin() { // Actualiza contadores visibles en la pantalla de Administradores
    const totalDom = Array.isArray(domiciliarios) ? domiciliarios.length : 0; // Total domiciliarios en memoria
    const totalProd = Array.isArray(productos) ? productos.length : 0; // Total productos en memoria
    const totalMov = Array.isArray(movimientos) ? movimientos.length : 0; // Total movimientos en memoria
    const totalOrd = Array.isArray(ordenes) ? ordenes.length : 0; // Total órdenes en memoria

    if (spanCountDomiciliarios) spanCountDomiciliarios.textContent = String(totalDom); // Muestra total domiciliarios
    if (spanCountProductos) spanCountProductos.textContent = String(totalProd); // Muestra total productos
    if (spanCountMovimientos) spanCountMovimientos.textContent = String(totalMov); // Muestra total movimientos
    if (spanCountOrdenes) spanCountOrdenes.textContent = String(totalOrd); // Muestra total órdenes
} // Cierra actualizarContadoresAdmin

function vaciarAlmacenamientoLocal() { // Elimina explícitamente las claves de datos y limpia localStorage
    try { // Protege el borrado en localStorage
        localStorage.removeItem('app_domiciliarios'); // Borra domiciliarios guardados
        localStorage.removeItem('app_productos'); // Borra productos guardados
        localStorage.removeItem('app_movimientos'); // Borra movimientos guardados
        localStorage.removeItem('app_ordenes'); // Borra órdenes guardadas
        localStorage.removeItem('app_facturas'); // Borra facturas guardadas
        localStorage.removeItem('app_tasa_cambio'); // Borra tasa guardada
        localStorage.clear(); // Vacía cualquier otra clave local asociada al origen
    } catch (error) { // Captura errores si localStorage falla
        console.error('Error al limpiar localStorage:', error); // Registra error en consola
    } // Cierra bloque catch
} // Cierra vaciarAlmacenamientoLocal

function limpiarTodaLaBaseDeDatos() { // Solicita dos confirmaciones antes de borrar todos los datos locales
    const primeraConfirmacion = confirm( // Primera advertencia al administrador
        '⚠️ PRIMERA CONFIRMACIÓN:\n\n' +
        'Estás a punto de eliminar TODOS los datos guardados de forma local en esta aplicación ' +
        '(domiciliarios, inventario, entradas/salidas e historial de órdenes).\n\n' +
        '¿Deseas continuar?'
    ); // Cierra primeraConfirmacion

    if (!primeraConfirmacion) { // Si cancela en la primera confirmación
        alert('Operación cancelada. No se eliminó ningún dato.'); // Avisa que no hubo cambios
        return; // Detiene la limpieza
    } // Cierra if primeraConfirmacion

    const segundaConfirmacion = confirm( // Segunda advertencia definitiva
        '🛑 SEGUNDA CONFIRMACIÓN (ÚLTIMA ADVERTENCIA):\n\n' +
        'Al aceptar, se borrará toda la información guardada localmente y la aplicación quedará como nueva.\n\n' +
        '¿Estás seguro de que deseas continuar?'
    ); // Cierra segundaConfirmacion

    if (!segundaConfirmacion) { // Si cancela en la segunda confirmación
        alert('Limpieza cancelada en la segunda confirmación. Tus datos siguen guardados.'); // Avisa que se conservan los datos
        return; // Detiene la limpieza
    } // Cierra if segundaConfirmacion

    domiciliarios = []; // Vacía domiciliarios en memoria
    productos = []; // Vacía productos en memoria
    movimientos = []; // Vacía movimientos en memoria
    ordenes = []; // Vacía órdenes en memoria
    itemsOrdenActual = []; // Vacía ítems temporales de orden

    vaciarAlmacenamientoLocal(); // Borra datos guardados de forma local en el navegador

    if (typeof inicializarCuentasIndividuales === 'function') { // Restaura las cuentas iniciales base si existe el helper
        inicializarCuentasIndividuales(); // Recrea cuentas iniciales tras localStorage.clear()
    } // Cierra comprobación cuentas

    if (typeof resetearFormularioDomiciliario === 'function') { // Restaura formulario de domiciliarios si existe
        resetearFormularioDomiciliario(); // Limpia campos y vistas previas
    } // Cierra comprobación formulario domiciliario

    if (typeof cerrarEditorPrecioProducto === 'function') { // Cierra editor de precio si existe
        cerrarEditorPrecioProducto(); // Oculta panel de precio
    } // Cierra comprobación editor precio

    if (typeof renderizarDomiciliarios === 'function') { // Redibuja tabla de domiciliarios
        renderizarDomiciliarios(); // Muestra tabla vacía
    } // Cierra comprobación domiciliarios

    if (typeof renderizarInventario === 'function') { // Redibuja tabla de inventario
        renderizarInventario(); // Muestra stock vacío
    } // Cierra comprobación inventario

    if (typeof window.sincronizarMovimientosInventario === 'function') { // Sincroniza movimientos
        window.sincronizarMovimientosInventario(); // Limpia selector e historial de movimientos
    } // Cierra comprobación movimientos

    if (typeof window.refrescarModuloOrdenes === 'function') { // Refresca módulo de órdenes
        window.refrescarModuloOrdenes(); // Actualiza selectores e historial vacío
    } // Cierra comprobación órdenes

    if (typeof window.refrescarModuloDashboard === 'function') { // Refresca módulo de dashboard
        window.refrescarModuloDashboard(); // Reinicia montos del dashboard a 0
    } // Cierra comprobación dashboard

    if (typeof alternarPanelCrearOrden === 'function') { // Oculta panel crear orden si estaba abierto
        alternarPanelCrearOrden(false); // Cierra panel de creación
    } // Cierra comprobación panel orden

    if (typeof renderizarTablaUsuariosAdmin === 'function') { // Actualiza tabla de usuarios si existe
        renderizarTablaUsuariosAdmin(); // Refresca listado de cuentas
    } // Cierra comprobación tabla usuarios

    actualizarContadoresAdmin(); // Actualiza los contadores a 0

    alert('✅ Todos los datos guardados localmente han sido eliminados. La aplicación quedó como nueva.'); // Confirma limpieza
} // Cierra limpiarTodaLaBaseDeDatos

if (btnLimpiarBaseDatos) { // Conecta clic al botón rojo de limpieza total
    btnLimpiarBaseDatos.addEventListener('click', function () { // Escucha clic del administrador
        limpiarTodaLaBaseDeDatos(); // Ejecuta flujo de doble confirmación y borrado
    }); // Cierra listener
} // Cierra comprobación btnLimpiarBaseDatos

window.refrescarModuloAdmin = function () { // Expone función de refresco para otros módulos
    actualizarContadoresAdmin(); // Actualiza los 4 contadores administrativos
}; // Cierra refrescarModuloAdmin

actualizarContadoresAdmin(); // Inicializa contadores al cargar el script